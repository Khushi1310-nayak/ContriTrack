import { NextRequest, NextResponse } from "next/server";
import { fetchThemedBlogHtml } from "@/lib/blog-proxy";

export const dynamic = "force-dynamic";

/** GET /blog/* — individual RankRoo articles, re-skinned in the ContriTrack theme. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string[] }> }) {
  try {
    const { slug } = await params;
    const slugPath = (slug ?? []).join("/");
    const { status, html, contentType } = await fetchThemedBlogHtml(slugPath);
    return new NextResponse(html, {
      status,
      headers: { "Content-Type": contentType, "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch (error) {
    console.error("Blog article proxy failed:", error);
    return NextResponse.json({ success: false, error: "Article temporarily unavailable" }, { status: 502 });
  }
}
