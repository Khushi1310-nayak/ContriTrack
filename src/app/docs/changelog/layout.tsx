import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Changelog — ContriTrack",
  description:
    "Release notes for ContriTrack: every notable change from v1.0.0 to the current version — features, payments, fairness scoring, security hardening, and developer API updates.",
  alternates: { canonical: "/docs/changelog" },
};

export default function ChangelogLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
