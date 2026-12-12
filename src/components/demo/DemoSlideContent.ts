/**
 * Demo slide content data for the "See How It Works" interactive tour.
 * Each slide pairs a single headline + minimal supporting line — no crowding.
 */

export interface DemoSlide {
  badge: string;
  badgeColor: string;
  title: string;
  subtitle: string;
  desc: string;
  buttonText: string;
  icon: string;
  accent: string;
}

import { Users, Github, Clock, Calendar, FileText, Activity } from "lucide-react";

const IconMap: Record<string, typeof Users> = {
  Users,
  Github,
  Clock,
  Calendar,
  FileText,
  Activity,
};

export const DEMO_SLIDES: DemoSlide[] = [
  {
    badge: "Step 01",
    badgeColor: "text-[#F2C1A3] bg-[#F2C1A3]/10 border-[#F2C1A3]/20",
    title: "Create Your Team Workspace",
    subtitle: "Start collaborative projects with organized workspaces built for transparency.",
    desc: "Assemble teams instantly. Define member roles, configure project repositories, and establish real accountability parameters within a premium academic collaborative space.",
    buttonText: "Setup Workspace",
    icon: "Users",
    accent: "text-[#F2C1A3]",
  },
  {
    badge: "Step 02",
    badgeColor: "text-[#F8CCAA] bg-[#F8CCAA]/10 border-[#F8CCAA]/20",
    title: "Connect GitHub Instantly",
    subtitle: "Track commits, pull requests, and contribution activity automatically.",
    desc: "No manual logs required. Sync public or private repositories via secure OAuth, compiling absolute coding telemetry curves and active contribution wave maps.",
    buttonText: "Authorize Repository",
    icon: "Github",
    accent: "text-[#F8CCAA]",
  },
  {
    badge: "Step 03",
    badgeColor: "text-[#CD9FA0] bg-[#CD9FA0]/10 border-[#CD9FA0]/20",
    title: "Assign & Track Tasks",
    subtitle: "Organize responsibilities with beautiful Kanban workflows.",
    desc: "Draft features, assign deadlines, and trace execution pipelines on glassmorphism Kanban columns that synchronize instantly with developer activity logs.",
    buttonText: "Create First Task",
    icon: "Clock",
    accent: "text-[#CD9FA0]",
  },
  {
    badge: "Step 04",
    badgeColor: "text-[#857C91] bg-[#857C91]/10 border-[#857C91]/20",
    title: "Monitor Team Contributions",
    subtitle: "Visualize exactly who contributed and how much.",
    desc: "Deep contribution percentages and leaderboard matrices showing real project pace. Keep track of fair performance with state-of-the-art interactive SVG radar curves.",
    buttonText: "Check Performance",
    icon: "Activity",
    accent: "text-[#857C91]",
  },
  {
    badge: "Step 05",
    badgeColor: "text-[#F2C1A3] bg-[#F2C1A3]/10 border-[#F2C1A3]/20",
    title: "Log Meetings & Decisions",
    subtitle: "Keep attendance, meeting notes, and action items beautifully organized.",
    desc: "Log meeting minutes, assign tasks, trace attendance indices, and compile robust checklist arrays that confirm project progress to institutional stakeholders.",
    buttonText: "Schedule Log",
    icon: "Calendar",
    accent: "text-[#F2C1A3]",
  },
  {
    badge: "Step 06",
    badgeColor: "text-[#F8CCAA] bg-[#F8CCAA]/10 border-[#F8CCAA]/20",
    title: "Export Professor-Ready Reports",
    subtitle: "Generate elegant PDF reports with contribution proof and analytics.",
    desc: "Compile one-click evidence audit portfolios containing GitHub heatmaps, timeline metrics, task tallies, and grading suggestions certified for professor review.",
    buttonText: "Export Certified PDF",
    icon: "FileText",
    accent: "text-[#F8CCAA]",
  },
];

export const TOTAL_SLIDES = DEMO_SLIDES.length;
export const SLIDE_DURATION_MS = 7000;

export function getIconComponent(iconName: string) {
  return IconMap[iconName] || Users;
}
