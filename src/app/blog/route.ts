import { NextResponse } from "next/server";
import { fetchThemedBlogHtml } from "@/lib/blog-proxy";

export const dynamic = "force-dynamic";

/** GET /blog — RankRoo index, re-skinned in the ContriTrack theme. */
export async function GET() {
  try {
    const { status, html, contentType } = await fetchThemedBlogHtml("");
    return new NextResponse(html, {
      status,
      headers: { "Content-Type": contentType, "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch (error) {
    console.error("Blog proxy failed:", error);
    return NextResponse.json({ success: false, error: "Blog temporarily unavailable" }, { status: 502 });
  }
}
