import type { Metadata } from "next";
import type { ReactNode } from "react";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return { alternates: { canonical: `/hubs/${slug}` } };
}

export default function HubLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
