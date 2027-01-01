export const WORKSPACE_PLANS = {
  FREE: {
    label: "Free",
    priceUsdPerSemester: 0,
    priceInrPerSemester: 0,
    listPriceInrPerSemester: 0,
    minimumMemberCount: 1,
    memberLimit: 4,
    aiGenerationsPerSemester: 5,
    analyticsHistoryDays: 30,
    developerApiAccess: false,
    pricingFeatures: [
      "1–4 workspace members, owner included",
      "Tasks, meetings, collaboration, and PDF/CSV sprint reports",
      "Basic GitHub sync and contribution metrics",
      "5 AI generations per semester",
      "Privacy, export, and account deletion controls",
    ],
  },
  TEAM: {
    label: "Team",
    priceUsdPerSemester: 5,
    // List prices. During the launch window the charged/displayed Team
    // price comes from getTeamPriceInr()/getTeamPriceUsd() below.
    priceInrPerSemester: 449,
    listPriceInrPerSemester: 449,
    minimumMemberCount: 5,
    memberLimit: 6,
    aiGenerationsPerSemester: 30,
    analyticsHistoryDays: 180,
    developerApiAccess: true,
    pricingFeatures: [
      "5–6 workspace members, owner included",
      "30 AI generations per semester",
      "180-day contribution analytics history",
      "Developer API (incl. CSV/PDF exports) and webhooks",
      "Privacy, export, and account deletion controls",
    ],
  },
  INSTITUTION: {
    label: "Institution",
    priceUsdPerSemester: 15,
    priceInrPerSemester: 1299,
    listPriceInrPerSemester: 1299,
    minimumMemberCount: 1,
    memberLimit: 100,
    aiGenerationsPerSemester: 100,
    analyticsHistoryDays: 365,
    developerApiAccess: true,
    pricingFeatures: [
      "Up to 100 workspace members",
      "100 AI generations per semester",
      "All five verified academic hub categories",
      "Faculty roles, scoped reports, and roster sync",
      "365-day analytics history and audit trail",
      "Privacy, export, and account deletion controls",
    ],
  },
} as const;

export type WorkspacePlanName = keyof typeof WORKSPACE_PLANS;

/**
 * Team launch offer — time-boxed for one month from 30 Dec 2026.
 * While active: Team charges ₹199 / displays $2 in every country.
 * After 30 Jan 2027 (23:59 IST) it expires automatically everywhere:
 * checkout returns to ₹449 and displays return to $5 / ₹449 with no
 * struck-through list price or launch badge. No code change needed
 * at expiry — the date check does it.
 */
export const TEAM_LAUNCH_OFFER_ENDS_AT = new Date("2027-01-30T18:29:59.999Z"); // 30 Jan 2027, 23:59 IST
export const TEAM_LAUNCH_END_LABEL = "30 Jan 2027";
export const TEAM_LAUNCH_PRICE_INR = 199;
export const TEAM_LAUNCH_PRICE_USD = 2;

export function isTeamLaunchOfferActive(now: Date = new Date()): boolean {
  return now.getTime() <= TEAM_LAUNCH_OFFER_ENDS_AT.getTime();
}

export function getTeamPriceInr(now: Date = new Date()): number {
  return isTeamLaunchOfferActive(now) ? TEAM_LAUNCH_PRICE_INR : WORKSPACE_PLANS.TEAM.listPriceInrPerSemester;
}

export function getTeamPriceUsd(now: Date = new Date()): number {
  return isTeamLaunchOfferActive(now) ? TEAM_LAUNCH_PRICE_USD : WORKSPACE_PLANS.TEAM.priceUsdPerSemester;
}

/** Display+charge prices for a plan right now (launch-aware). */
export function getPlanPrices(
  plan: WorkspacePlanName,
  now: Date = new Date()
): { usd: number; inr: number; listUsd: number; listInr: number; launchActive: boolean } {
  const base = WORKSPACE_PLANS[plan];
  if (plan !== "TEAM") {
    return { usd: base.priceUsdPerSemester, inr: base.priceInrPerSemester, listUsd: base.priceUsdPerSemester, listInr: base.listPriceInrPerSemester, launchActive: false };
  }
  const launchActive = isTeamLaunchOfferActive(now);
  return {
    usd: getTeamPriceUsd(now),
    inr: getTeamPriceInr(now),
    listUsd: base.priceUsdPerSemester,
    listInr: base.listPriceInrPerSemester,
    launchActive,
  };
}

export const ACADEMIC_HUB_CATEGORIES = [
  {
    type: "capstone",
    name: "Senior Capstone & Thesis Observatory",
    description: "Track approved workspace tasks, repository activity, and contribution balance.",
    icon: "GraduationCap",
    bannerGradient: "from-[#CD9FA0]/20 via-[#16182c] to-[#F2C1A3]/10",
  },
  {
    type: "open_source",
    name: "Open-Source University Innovation Hub",
    description: "Review linked repositories, pull requests, commits, and project activity.",
    icon: "GitPullRequest",
    bannerGradient: "from-[#F2C1A3]/20 via-[#16182c] to-[#F8CCAA]/10",
  },
  {
    type: "ai_research",
    name: "AI & Data Science Research Lab Hub",
    description: "Coordinate approved research workspaces and contribution telemetry.",
    icon: "BrainCircuit",
    bannerGradient: "from-[#F8CCAA]/20 via-[#16182c] to-[#CD9FA0]/10",
  },
  {
    type: "hackathon",
    name: "Competitive Hackathon & Build Sprint Hub",
    description: "Follow real workspace tasks, repository activity, and sprint progress.",
    icon: "Zap",
    bannerGradient: "from-[#CD9FA0]/25 via-[#16182c] to-[#F2C1A3]/15",
  },
  {
    type: "faculty_oversight",
    name: "Departmental Faculty & Grading Oversight Hub",
    description: "Review only the institution workspaces and reports shared with faculty.",
    icon: "ShieldCheck",
    bannerGradient: "from-[#F2C1A3]/25 via-[#16182c] to-[#CD9FA0]/15",
  },
] as const;

export interface PlanPeriod {
  startsAt: Date;
  endsAt: Date;
}

function addMonthsClamped(date: Date, months: number): Date {
  const day = date.getDate();
  const result = new Date(date);
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

export function getCurrentPlanPeriod(startedAt: Date, now = new Date()): PlanPeriod {
  const monthsSinceStart = (now.getFullYear() - startedAt.getFullYear()) * 12
    + now.getMonth() - startedAt.getMonth();
  let semesterOffset = Math.max(0, Math.floor(monthsSinceStart / 6) * 6);
  let startsAt = addMonthsClamped(startedAt, semesterOffset);

  if (startsAt > now && semesterOffset >= 6) {
    semesterOffset -= 6;
    startsAt = addMonthsClamped(startedAt, semesterOffset);
  }

  return { startsAt, endsAt: addMonthsClamped(startsAt, 6) };
}

export function isWorkspacePlan(value: string): value is WorkspacePlanName {
  return value in WORKSPACE_PLANS;
}

/** Days after expiry during which the paid plan's limits remain in effect. */
export const PLAN_GRACE_DAYS = 7;

export function getPlanGraceEnd(planPeriodEndsAt: Date): Date {
  return new Date(planPeriodEndsAt.getTime() + PLAN_GRACE_DAYS * 24 * 60 * 60 * 1000);
}

export function isWithinPlanGrace(
  plan: string,
  planPeriodEndsAt: Date | null,
  now = new Date()
): boolean {
  return Boolean(
    isWorkspacePlan(plan) &&
    plan !== "FREE" &&
    planPeriodEndsAt &&
    planPeriodEndsAt <= now &&
    getPlanGraceEnd(planPeriodEndsAt) > now
  );
}

export function getEffectiveWorkspacePlan(
  plan: string,
  planPeriodEndsAt: Date | null,
  now = new Date()
): WorkspacePlanName {
  if (!isWorkspacePlan(plan)) return "FREE";
  if (plan === "FREE") return plan;
  // Paid plan remains effective through its 7-day grace period after expiry.
  if (!planPeriodEndsAt || getPlanGraceEnd(planPeriodEndsAt) <= now) return "FREE";
  return plan;
}
