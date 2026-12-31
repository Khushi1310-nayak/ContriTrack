import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Jain's Fairness Index Calculator — ContriTrack",
  description:
    "Free interactive Jain's Fairness Index calculator for student teams: enter commits, PRs, tasks and meetings per member and see how evenly your group project's work is shared.",
  alternates: { canonical: "/fairness-index" },
};

export default function FairnessIndexLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
