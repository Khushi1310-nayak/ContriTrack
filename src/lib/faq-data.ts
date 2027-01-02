// lib/faq-data.ts
// Single source of truth for user-facing answers. Rendered by /faq today,
// and used as the knowledge base for the Contri AI assistant (next phase).

export interface FaqQuestion {
  q: string;
  a: string[];
  bullets?: string[];
}

export interface FaqCategory {
  id: string;
  label: string;
  questions: FaqQuestion[];
}

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "getting-started",
    label: "Getting started",
    questions: [
      {
        q: "What is ContriTrack?",
        a: [
          "ContriTrack is a collaboration workspace built for student teams and their professors. It combines team workspaces, a sprint Kanban board, meeting logs, and GitHub activity tracking so everyone can see who actually did what — before demo day, not after.",
          "The fairness score shown on every report is Jain's Fairness Index: a simple 0–100% measure of how evenly recorded work was shared across the team.",
        ],
      },
      {
        q: "How do I get started?",
        a: ["Getting a team set up takes about two minutes:"],
        bullets: [
          "Create a free account (email, Google, or GitHub) and verify your email",
          "Create a workspace for your project and invite teammates with the workspace invite code",
          "Add tasks to the Kanban board and assign owners and due dates",
          "Connect GitHub to sync commits and pull requests automatically",
          "Log meetings as you go, then generate your sprint report",
        ],
      },
      {
        q: "Can I try it before signing up?",
        a: [
          "Yes — open the read-only demo workspace at contritrack.app/demo. It uses dummy data, so you can click through the dashboard, Kanban board, analytics and a sample report with nothing to save and no account needed. The sample Sprint Report on the home page shows the fairness output in miniature.",
        ],
      },
    ],
  },
  {
    id: "teams",
    label: "Teams & workspaces",
    questions: [
      {
        q: "How many members can a workspace have?",
        a: [
          "On the Free plan, up to 4 members including the owner — sized for most college project teams. Team supports 5–6 members, and Institution supports up to 100 with faculty roles and scoped reports.",
          "If your workspace is full, the owner can upgrade — or a member can leave, but the usual path is upgrading the workspace.",
        ],
      },
      {
        q: "How do invites work?",
        a: [
          "The workspace owner (or an admin) shares the workspace invite code, and teammates join with it from their dashboard. For security, invite codes rotate automatically every 5 minutes — if a code doesn't work, just ask for a fresh one from the workspace page.",
        ],
      },
      {
        q: "Who can buy a paid plan for the team?",
        a: [
          "Only the workspace owner — the group admin. One purchase covers the whole workspace; teammates never pay individually. That's also why paid checkout lives on the owner's Upgrade page.",
        ],
      },
    ],
  },
  {
    id: "github-fairness",
    label: "GitHub & fairness",
    questions: [
      {
        q: "What is Jain's Fairness Index?",
        a: [
          "It's a standard mathematical measure of how evenly a quantity is distributed. ContriTrack applies it to each member's recorded contribution (commits, tasks completed, meetings attended, pull requests).",
          "100% means perfectly equal shares. 79% — like our sample report — means the work was noticeably uneven but not dominated by one person. Lower scores flag free-riding risk early, while there's still time to rebalance.",
        ],
      },
      {
        q: "Is the fairness score proof someone didn't contribute?",
        a: [
          "No — and ContriTrack says so on every report. The index is an activity indicator based on recorded signals (GitHub commits, completed tasks, meeting attendance). It doesn't count design work, research, writing, or pair programming done offline, so use it as a conversation starter for the team, not as an auto-grader by itself.",
        ],
      },
      {
        q: "What GitHub data does ContriTrack sync?",
        a: [
          "When you connect a repository, ContriTrack syncs commits (with real additions/deletions), pull requests (including merge times), collaborators, and branches. Push webhooks keep it fresh in near real time, and you can also sync manually.",
          "Line counts come from GitHub's own commit stats — never estimated. If a detail fetch fails, existing numbers are kept rather than guessed. Each sync covers up to the 1,000 most recent commits and up to 500 collaborators, pull requests and issues — caps student repos rarely reach, and regular syncing keeps history complete as work happens.",
        ],
      },
    ],
  },
  {
    id: "reports-ai",
    label: "Reports & AI",
    questions: [
      {
        q: "What reports can I generate?",
        a: [
          "Sprint contribution reports in the dashboard, plus exportable PDF certificates (with a public /verify/<id> link anyone can check) and CSV exports formatted for LMS grading (Canvas, Blackboard, Excel). Reports show per-member tasks, commits, meetings, contribution share, and the fairness index.",
        ],
      },
      {
        q: "What does the AI actually do?",
        a: [
          "ContriTrack's AI turns your sprint's real data into plain-language insight: a sprint summary, workload-balance observations, and burnout signals (late-night sessions, overdue clustering) computed from actual timestamps. Correlations come from your workspace data; the written summary is generated with a language model.",
          "If AI generations run out for the semester, rule-based analysis (scores, fairness, attendance) keeps working — only the generated summaries pause.",
        ],
      },
      {
        q: "How many AI generations do I get?",
        a: [
          "Free workspaces include 5 AI generations per semester, Team includes 30, and Institution includes 100. The counter resets each semester and shows remaining generations on the dashboard. If generations run out, AI-written summaries pause until the reset or an upgrade — fairness scores and rule-based insights from your workspace data keep refreshing. AI is never required to use the core product.",
        ],
      },
    ],
  },
  {
    id: "pricing",
    label: "Pricing & billing",
    questions: [
      {
        q: "What does ContriTrack cost?",
        a: [
          "The Free plan is free forever for up to 4 members. Paid plans are billed once per semester (6 months) per workspace — not monthly:",
        ],
        bullets: [
          "Team — $2 / ₹199 launch offer until 30 Jan 2027, then $5 / ₹449 (5–6 members, 30 AI generations, 180-day history, Developer API incl. API CSV/PDF exports + webhooks)",
          "Institution — $15 / ₹1,299 per semester (up to 100 members, 100 AI generations, 365-day history, academic hubs, faculty roles)",
        ],
      },
      {
        q: "How does renewal work? Am I auto-charged?",
        a: [
          "Never auto-charged. There is no card mandate and no surprise renewal. The Team launch price (₹199 / $2) runs until 30 Jan 2027 and then returns to ₹449 / $5 automatically — you'll always see the exact amount before paying. We email the workspace owner 7 days and 1 day before expiry, and every paid plan includes a 7-day grace period after expiry with plan limits kept.",
          "Renew anytime from the Upgrade page. Renewing early simply extends your plan from its current expiry — no paid days are lost, even during grace. After grace, the workspace returns to Free limits and your data is kept.",
        ],
      },
      {
        q: "Which payment methods are accepted?",
        a: [
          "Payments run through Razorpay: UPI, credit/debit cards, and netbanking are supported, charged in INR (Team ₹199 during the launch offer until 30 Jan 2027, then ₹449; Institution ₹1,299). USD prices ($2 launch / $5 list, $15 Institution) are shown for reference. Invoices for every transaction are downloadable from the Upgrade page's payment history.",
        ],
      },
      {
        q: "Can I get a refund?",
        a: [
          "Yes — accidental or duplicate charges can be refunded within 7 days of payment, returned to the original payment method within 5–7 business days (see the Terms). If a payment doesn't activate your plan, contact us through the Feedback page and we'll activate it or refund in full.",
        ],
      },
    ],
  },
  {
    id: "privacy-security",
    label: "Privacy & security",
    questions: [
      {
        q: "How is my account protected?",
        a: [
          "Sign-in runs on Firebase Authentication with server-verified sessions, and every workspace action re-checks membership. Tokens are verified with revocation checking, so password changes instantly invalidate old sessions.",
          "You can also enable two-factor authentication in Settings (email or SMS OTP) — the server session is withheld until the challenge passes.",
        ],
      },
      {
        q: "Is my GitHub access safe?",
        a: [
          "GitHub connection uses OAuth with read-only repository scopes for telemetry. Access tokens are encrypted at rest with AES-256-GCM and are never shown in the interface. You can disconnect GitHub anytime from Settings, which removes the stored token.",
        ],
      },
      {
        q: "Can I export or delete my data?",
        a: [
          "Yes. Settings includes an encrypted backup export of your data, PDF/CSV reports for anything generated, and one-click account deletion. Deleted accounts enter a 14-day recovery window before permanent erasure — you can restore within that period, after which the purge is forensic and complete.",
        ],
      },
    ],
  },
  {
    id: "troubleshooting",
    label: "Troubleshooting",
    questions: [
      {
        q: "My verification email never arrived. What do I do?",
        a: [
          "Check your Spam or Promotions folder first — verification mail from a new sender often lands there. Mark it \"Not spam\" so future mail reaches your inbox.",
          "Still nothing? Use Resend verification on the confirm screen (available every 60 seconds), and double-check the email address you typed at signup.",
        ],
      },
      {
        q: "My invite code says invalid or expired.",
        a: [
          "Invite codes rotate every 5 minutes for security, so an older code may have been replaced. Ask the workspace owner/admin to open the workspace page and share the current code shown there.",
        ],
      },
      {
        q: "GitHub activity isn't showing up. Why?",
        a: [
          "A few things to check:",
        ],
        bullets: [
          "The repository is linked to this workspace (connect it from GitHub Projects)",
          "You're syncing with the account that has access to that repo",
          "Pushes happened after the last sync — hit Sync now, webhooks usually catch up within minutes",
          "Commits made under a different git email/name won't match your profile — add that email to the GitHub account you connected",
        ],
      },
    ],
  },
];

export const ALL_FAQS = FAQ_CATEGORIES.flatMap((c) => c.questions);
