import type { MetadataRoute } from "next";
import { ACADEMIC_HUB_CATEGORIES } from "@/lib/workspace-plans";

const BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://www.contritrack.app";

// Regenerate hourly so newly published blog articles appear automatically.
export const revalidate = 3600;

const STATIC_ROUTES: Array<{
  path: string;
  priority: number;
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
}> = [
  { path: "/", priority: 1.0, changeFrequency: "weekly" },
  { path: "/docs", priority: 0.9, changeFrequency: "weekly" },
  { path: "/docs/changelog", priority: 0.7, changeFrequency: "weekly" },
  { path: "/blog", priority: 0.8, changeFrequency: "weekly" },
  { path: "/faq", priority: 0.8, changeFrequency: "monthly" },
  { path: "/fairness-index", priority: 0.8, changeFrequency: "monthly" },
  { path: "/for-professors", priority: 0.8, changeFrequency: "monthly" },
  { path: "/demo", priority: 0.7, changeFrequency: "monthly" },
  { path: "/hubs", priority: 0.8, changeFrequency: "weekly" },
  { path: "/about", priority: 0.8, changeFrequency: "monthly" },
  { path: "/upgrade", priority: 0.7, changeFrequency: "monthly" },
  { path: "/feedback", priority: 0.5, changeFrequency: "monthly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
  { path: "/delete-account", priority: 0.2, changeFrequency: "yearly" },
];

/**
 * Discovers published article slugs from the RankRoo blog index.
 * Handles hrefs in any upstream shape: /blog/<slug>,
 * https://www.contritrack.app/blog/<slug>, or the raw
 * rankroo.app/hb/contritrack-ba9q/<slug> form. Failures degrade to the
 * static list — the sitemap must never break the build.
 */
async function discoverBlogArticles(): Promise<string[]> {
  try {
    const res = await fetch("https://rankroo.app/hb/contritrack-ba9q", {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const html = await res.text();

    const slugs = new Set<string>();
    for (const match of html.matchAll(/href="([^"]+)"/gi)) {
      const href = match[1];
      const blogMatch =
        href.match(/\/blog\/([a-z0-9][a-z0-9\-_/]*)/i) ||
        href.match(/\/hb\/contritrack-ba9q\/([a-z0-9][a-z0-9\-_/]*)/i);
      if (!blogMatch) continue;
      const slug = blogMatch[1].replace(/\/+$/, "");
      if (slug && !slug.includes(".")) slugs.add(slug);
    }
    return Array.from(slugs);
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const blogSlugs = await discoverBlogArticles();

  const routes = [
    ...STATIC_ROUTES,
    ...ACADEMIC_HUB_CATEGORIES.map((cat) => ({
      path: `/hubs/${cat.type}`,
      priority: 0.7,
      changeFrequency: "weekly" as const,
    })),
    ...blogSlugs.map((slug) => ({
      path: `/blog/${slug}`,
      priority: 0.8,
      changeFrequency: "monthly" as const,
    })),
  ];

  return routes.map((route) => ({
    url: `${BASE_URL}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
