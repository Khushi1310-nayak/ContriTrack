// lib/blog-proxy.ts
// Serves the Launch Llama / RankRoo-hosted ContriTrack articles under
// contritrack.app/blog, re-skinned into the ContriTrack theme.
//
// The upstream page (rankroo.app/hb/contritrack-ba9q) is a simple static
// HTML document with one inline stylesheet. We fetch it server-side,
// drop its header/footer, swap its stylesheet for our dark brand theme,
// and wrap the body in our own masthead/footer. Article content, links
// and structure come straight from upstream — publishing stays with Tom.

const UPSTREAM_BASE = "https://rankroo.app/hb/contritrack-ba9q";

const THEMED_CSS = `
*,*::before,*::after{box-sizing:border-box}
body{margin:0;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#edeaf3;background:#0e0f17;-webkit-font-smoothing:antialiased}
a{color:inherit}
img{max-width:100%;height:auto;display:block}
.ct-head{border-bottom:1px solid rgba(255,255,255,.08);background:rgba(14,15,23,.92)}
.ct-head .wrap{max-width:72rem;margin:0 auto;padding:0 24px;height:64px;display:flex;align-items:center;justify-content:space-between}
.ct-brand{font-family:Georgia,"Times New Roman",serif;font-size:1.2rem;text-decoration:none;letter-spacing:-.01em;color:#fff}
.ct-brand em{font-style:normal;color:#F2C1A3}
.ct-nav{display:flex;gap:20px;font-size:.85rem}
.ct-nav a{color:#9d97ad;text-decoration:none}
.ct-nav a.ct-blog-link{color:#F8CCAA}
.ct-nav a:hover{color:#fff}
.ct-foot{border-top:1px solid rgba(255,255,255,.08);padding:32px 0;text-align:center;font-size:.75rem;color:#857C91}
.ct-foot a{color:#857C91}
.wrap{max-width:48rem;margin:0 auto;padding:0 20px}
main{padding:48px 0 56px}
h1.title{font-family:Georgia,"Times New Roman",serif;font-size:2.5rem;line-height:1.15;font-weight:400;letter-spacing:-.02em;margin:12px 0 0;color:#fff}
h1.blog{font-family:Georgia,"Times New Roman",serif;font-size:2rem;font-weight:400;letter-spacing:-.02em;margin:0;color:#fff}
.muted{color:#857C91;font-size:.875rem}
.lead{color:#b9b3c7;margin-top:8px}
.post{margin-top:40px}
.post a.card{text-decoration:none;display:block}
.post a.card:hover h2{text-decoration:underline;text-decoration-color:#F2C1A3}
.post h2{font-size:1.25rem;font-weight:600;margin:0;color:#fff}
.post p{color:#a79fb5;margin:4px 0 0}
.cover{aspect-ratio:1200/630;width:100%;object-fit:cover;border-radius:16px;box-shadow:0 0 0 1px rgba(255,255,255,.1);margin-bottom:16px}
.article{margin-top:32px}
.article h2{font-family:Georgia,"Times New Roman",serif;font-size:1.5rem;font-weight:400;margin:1.6em 0 0.5em;letter-spacing:-.01em;color:#fff}
.article h3{font-size:1.1rem;font-weight:600;margin:1.3em 0 0.4em;color:#fff}
.article p{margin:0.8em 0;line-height:1.75;color:#cfc9dc}
.article ul,.article ol{margin:0.8em 0;padding-left:1.4em;line-height:1.75;color:#cfc9dc}
.article ul{list-style:disc}
.article ol{list-style:decimal}
.article li{margin:0.25em 0}
.article a{color:#F2C1A3;text-decoration:underline;text-underline-offset:3px}
.article img{border-radius:12px;margin:1.2em 0}
.article table{width:100%;border-collapse:collapse;margin:1em 0;font-size:0.9rem;color:#cfc9dc}
.article th,.article td{border:1px solid rgba(255,255,255,.09);padding:0.5em 0.7em;text-align:left}
.article th{background:rgba(255,255,255,.04);color:#fff}
.article blockquote{border-left:3px solid #F2C1A3;padding-left:1em;color:#d8d2e4;margin:1em 0}
.article .callout{display:grid;grid-template-columns:28px 1fr;gap:0 12px;border:1px solid rgba(255,255,255,.09);background:#171825;border-radius:12px;padding:16px 18px;margin:1.4em 0}
.article .callout::before{content:"✓";grid-row:span 2;width:28px;height:28px;display:grid;place-items:center;border:1px solid rgba(255,255,255,.12);background:#12131e;border-radius:8px;font-size:13px;color:#F2C1A3}
.article .callout.tip::before{content:"💡"}
.article .callout.warn::before{content:"!";font-weight:700;color:#F2C1A3}
.article .callout>strong:first-child{display:block;color:#fff}
.article .callout p{margin:0.35em 0 0;color:#a79fb5;font-size:0.95em}
.article .duo{display:grid;gap:12px;margin:1.2em 0}
@media (min-width:640px){.article .duo{grid-template-columns:1fr 1fr}}
.article .duo>div,.article .box{border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:14px 16px;background:#141523}
.article .box{margin:1em 0}
.article .duo h4,.article .box h4{font-weight:600;color:#fff;margin:0 0 0.3em}
.article .duo p,.article .box li,.article .box p{color:#a79fb5;font-size:0.95em}
.article .box ul{margin:0.4em 0 0}
.article .personas{display:grid;gap:12px;margin:1.2em 0}
@media (min-width:640px){.article .personas{grid-template-columns:1fr 1fr}}
.article .personas>div{border:1px solid rgba(255,255,255,.08);border-radius:12px;padding:14px 16px;background:#141523}
.article .personas .emoji{font-size:1.3rem;display:block}
.article .personas h4{font-weight:600;color:#fff;margin:0.3em 0 0.2em}
.article .personas p{margin:0;color:#a79fb5;font-size:0.95em}
.article ul.checks{list-style:none;padding-left:0}
.article ul.checks li::before{content:"✓ ";color:#F2C1A3;font-weight:700}
.article h4.list-head{font-weight:600;margin:1em 0 0.2em;color:#fff}
.article .table-note{font-style:italic;color:#857C91;font-size:0.92em}
.article .meta-line{font-size:0.95em}
.article .promo{border:1px solid rgba(255,255,255,.09);border-radius:12px;padding:16px 18px;margin:1.4em 0;background:#141523}
.article .promo .kicker{font-family:ui-monospace,monospace;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#F8CCAA}
.article .promo h4{font-weight:600;margin:0.4em 0 0.2em;color:#fff}
.article .promo a.btn{display:inline-block;margin-top:0.6em;background:linear-gradient(to right,#F2C1A3,#F8CCAA);color:#12131e;text-decoration:none;padding:8px 14px;border-radius:8px;font-size:0.9em;font-weight:600}
.article .table-wrap{overflow-x:auto}
/* --- ContriTrack polish: readable serif long-form + staggered entrance --- */
html{scroll-behavior:smooth}
::selection{background:rgba(242,193,163,.35);color:#fff}
.article{font-size:1.075rem}
.article p{font-family:Georgia,"Times New Roman",serif;font-size:1.13em;line-height:1.85;color:#d6d0e2;letter-spacing:.002em}
.article li{font-family:Georgia,"Times New Roman",serif;font-size:1.05em;line-height:1.8;color:#d6d0e2}
.article strong{color:#fff;font-weight:600}
.article .lead{font-family:Georgia,"Times New Roman",serif;font-size:1.2em;line-height:1.7;color:#c9c2d8}
.article blockquote{font-family:Georgia,"Times New Roman",serif;font-style:italic;font-size:1.08em;background:rgba(242,193,163,.05);border-radius:0 12px 12px 0;padding:14px 18px 14px 1.1em}
.article .callout p,.article .box p,.article .duo p,.article .personas p{font-family:ui-sans-serif,system-ui,sans-serif;font-size:.95em;line-height:1.65}
.article .ct-reveal{opacity:0;transform:translateY(26px);transition:opacity .8s cubic-bezier(.22,.9,.32,1),transform .8s cubic-bezier(.22,.9,.32,1)}
.article .ct-reveal.ct-in{opacity:1;transform:none}
.post a.card{transition:transform .35s cubic-bezier(.22,.9,.32,1)}
.post a.card:hover{transform:translateY(-3px)}
.post a.card:hover .cover{box-shadow:0 18px 44px rgba(0,0,0,.5),0 0 0 1px rgba(242,193,163,.25)}
.cover{transition:box-shadow .35s ease,transform .35s ease}
.article a:hover{color:#F8CCAA}
.article img{box-shadow:0 14px 40px rgba(0,0,0,.45)}
.ct-head{position:sticky;top:0;z-index:20}
@media (prefers-reduced-motion:reduce){.article .ct-reveal{opacity:1;transform:none;transition:none}html{scroll-behavior:auto}}
`;

function extractTitle(html: string): string {
  const m = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return m?.[1]?.trim() || "Blog · ContriTrack";
}

function absoluteAssetUrls(html: string): string {
  // Upstream-local assets (images etc.) must resolve against rankroo.app;
  // page links (href="/blog...", href="/") intentionally stay on our domain.
  return html
    .replace(/src="\/((?!blog)(?!$))/g, 'src="https://rankroo.app/$1')
    .replace(/href="\/((?!blog)(?!$))/g, 'href="https://rankroo.app/$1"')
    .replace(/href="\/(blog[^"]*)"/g, 'href="/$1"')
    .replace(/src="\/(blog[^"]*)"/g, 'src="/$1"');
}

export async function fetchThemedBlogHtml(slugPath: string): Promise<{ status: number; html: string; contentType: string }> {
  const target = slugPath ? `${UPSTREAM_BASE}/${slugPath}` : UPSTREAM_BASE;

  const res = await fetch(target, {
    cache: "no-store",
    headers: {
      // RankRoo sits behind Cloudflare bot checks; fetch as a browser.
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
      Accept: "text/html,application/xhtml+xml",
    },
  });

  const contentType = res.headers.get("content-type") || "text/html; charset=utf-8";
  const raw = await res.text();

  // Non-HTML payloads (feed.json, images) pass through untouched.
  if (!contentType.includes("text/html")) {
    return { status: res.status, html: raw, contentType };
  }

  const title = extractTitle(raw);

  const bodyMatch = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  let body = bodyMatch?.[1] ?? raw;
  body = body
    .replace(/<header[^>]*class="[^"]*top[^"]*"[^>]*>[\s\S]*?<\/header>/i, "")
    .replace(/<footer[^>]*class="[^"]*bottom[^"]*"[^>]*>[\s\S]*?<\/footer>/i, "");
  body = absoluteAssetUrls(body.trim());

  const html = `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0e0f17">
<link rel="shortcut icon" href="https://www.contritrack.app/favicon.ico" type="image/x-icon">
<link rel="icon" href="https://www.contritrack.app/favicon.ico" type="image/x-icon" sizes="any">
<link rel="icon" href="https://www.contritrack.app/icon" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="https://www.contritrack.app/apple-icon" type="image/png" sizes="180x180">
<title>${title.replace(/</g, "&lt;")}</title>
<link rel="canonical" href="https://www.contritrack.app/blog${slugPath ? `/${slugPath}` : ""}">
<style>${THEMED_CSS}</style>
</head>
<body>
<header class="ct-head"><div class="wrap">
  <a class="ct-brand" href="/blog">Contri<em>Track</em> <span style="color:#857C91;font-size:.8rem;font-family:ui-sans-serif,system-ui,sans-serif">Blog</span></a>
  <nav class="ct-nav"><a href="/">Home</a><a class="ct-blog-link" href="/blog">Blog</a><a href="/dashboard">Dashboard</a></nav>
</div></header>
${body}
<footer class="ct-foot"><div class="wrap">© ${new Date().getFullYear()} ContriTrack · <a href="https://rankroo.app/?utm_source=hosted_blog&amp;utm_medium=footer">Blog by Rankroo</a></div></footer>
<script>
(function(){
  var els = document.querySelectorAll(".article > *, .post, main h1, .lead");
  if (!els.length) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;
  els.forEach(function(el, i){ el.classList.add("ct-reveal"); el.style.transitionDelay = ((i % 6) * 70) + "ms"; });
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (e.isIntersecting) { e.target.classList.add("ct-in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });
  els.forEach(function(el){ io.observe(el); });
})();
</script>
</body>
</html>`;

  return { status: res.status, html, contentType: "text/html; charset=utf-8" };
}
