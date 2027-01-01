"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Scale, ShieldCheck } from "lucide-react";

interface TermsItem {
  id: string;
  category: "usage" | "billing" | "api" | "governance";
  badge: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

const termsItems: TermsItem[] = [
  {
    id: "plans-pricing",
    category: "billing",
    badge: "Plans & Pricing",
    title: "1. Plans, pricing & billing periods",
    paragraphs: [
      "ContriTrack offers three workspace plans, billed once per workspace, per semester (6 months) — never monthly:",
    ],
    bullets: [
      "Free — ₹0 / $0 for 1–4 members (owner included), 5 AI generations per semester, 30-day analytics history.",
      "Team — for 5–6 members, 30 AI generations, 180-day history, CSV/PDF reports, developer API + webhooks. Launch offer: ₹199 / $2 until 30 Jan 2027 (23:59 IST), then ₹449 / $5 per semester.",
      "Institution — up to 100 members, 100 AI generations, 365-day history, faculty roles, scoped reports, and academic hubs: ₹1,299 / $15 per semester.",
      "Only the workspace owner pays — one payment covers every member. Checkout always charges in INR via Razorpay (UPI, cards, netbanking); USD prices are shown for reference only.",
      "Plans are never auto-charged and there is no card mandate. Renewing early extends the plan from its current expiry, so no paid days are lost. We email the owner 7 days and 1 day before expiry, and every paid plan includes a 7-day grace period with limits kept; after grace the workspace returns to Free limits (your data is kept).",
    ],
  },
  {
    id: "payments-refunds",
    category: "billing",
    badge: "Razorpay · 7-Day Refunds",
    title: "2. Payments, invoices & refunds",
    paragraphs: [
      "Payment is collected and processed by Razorpay. A plan activates for six months as soon as a payment is verified, and an invoice for every transaction is downloadable from the Upgrade page's payment history.",
      "If a payment does not activate your plan, contact us through the feedback page and we will activate it or refund the charge in full. Accidental or duplicate charges can be refunded on request within 7 days of payment; approved refunds return to the original payment method within 5–7 business days. Refunding the payment that activated your current plan ends that entitlement and returns the workspace to Free limits.",
    ],
  },
  {
    id: "telemetry-integrity",
    category: "usage",
    badge: "Academic Integrity",
    title: "3. Telemetry integrity & anti-spoofing",
    paragraphs: [
      "ContriTrack exists to make real contribution visible. Intentionally manipulating the record — scripted or fake commits, dummy completed tasks, false meeting attendance, or creating accounts/workspaces to disguise contribution — undermines academic honesty and may result in suspension of accounts, API keys, or workspace access.",
      "Reports should reflect work your team actually did. If you believe synced data is wrong (for example, a mis-attributed commit), disconnect and re-sync the repository or contact us rather than editing evidence by hand.",
    ],
  },
  {
    id: "fairness-ai",
    category: "usage",
    badge: "Activity Indicator",
    title: "4. Fairness scores & AI features — read honestly",
    paragraphs: [
      "Jain's Fairness Index in ContriTrack is calculated from recorded activity — GitHub commits and pull requests, completed tasks, and meeting attendance (weighted 10 / 25 / 15 / 10). It is an activity indicator, not proof of complete contribution: research, design, writing, and pair work may not leave commits behind, so it should support — never replace — a professor's judgement.",
      "AI summaries and insights are generated from your workspace data and may contain errors. Review AI output before relying on it for grading or team decisions, and do not enter confidential information into AI features unless you are authorized to share it with the AI provider.",
    ],
  },
  {
    id: "api-policy",
    category: "api",
    badge: "Team & Institution · 60 Req/Min",
    title: "5. Developer REST API & rate limiting",
    paragraphs: [
      "The Developer REST API (Bearer tokens prefixed ct_live_) is available on Team and Institution plans only. Each token is limited to 60 requests per minute; keys are stored hashed, are confidential and non-transferable, and should be kept secret by the workspace that owns them.",
      "Attempting to bypass rate limits, harvest other workspaces' tokens, or overload endpoints may result in key suspension and account action. Outgoing webhooks deliver event payloads only to endpoint URLs your workspace configures — keep those endpoints secure and verify signatures where supported.",
    ],
  },
  {
    id: "hubs-policy",
    category: "governance",
    badge: "Approved Institution Workspaces",
    title: "6. Academic hubs — explicit linking only",
    paragraphs: [
      "Academic hubs (/hubs) feature approved Institution workspaces only. A workspace appears in a hub only when its owner explicitly links it and the institution/hub is reviewed and approved — workspaces are never added automatically, and hubs are not sample or demo records.",
      "Project details and faculty reports inside a hub are limited to approved hub members and members of linked institution workspaces; faculty access is assigned by the hub administrator. Owners are responsible for linking only workspaces they are authorized to share.",
    ],
  },
  {
    id: "roles-policy",
    category: "governance",
    badge: "5-Minute Invite Codes",
    title: "7. Roles, invites & workspace responsibility",
    paragraphs: [
      "Workspace owners control membership, roles, repository connections, hub links, and billing. Invite codes rotate every 5 minutes for security — share a code only with the teammates it is intended for, and ask for a fresh code if one expires.",
      "Members are responsible for the accuracy of the tasks, meetings, and connections they contribute. Owners and maintainers must not invite unauthorized external parties into private student workspaces, and must keep the team roster accurate.",
    ],
  },
  {
    id: "recovery-policy",
    category: "usage",
    badge: "14-Day Recovery",
    title: "8. Account deletion & 14-day recovery",
    paragraphs: [
      "When you delete your account from Settings, it is deactivated and an encrypted recovery archive is retained for 14 days; you can restore it during that window by signing in again. After the window, a scheduled daily purge permanently removes the archive and associated records.",
      "Deleting your account deletes workspaces you own right away, removes your memberships elsewhere, and unassigns tasks you owned in other people's workspaces. Full details are on the account deletion page.",
    ],
  },
  {
    id: "sla-policy",
    category: "governance",
    badge: "No SLA",
    title: "9. Availability, changes & acceptable use",
    paragraphs: [
      "ContriTrack aims for reliable availability on its hosting and database providers, but this is not a contractual SLA or financial guarantee. Scheduled maintenance or third-party incidents may briefly interrupt service, and features may change over time.",
      "We may update these Terms or plan pricing; changes take effect when posted on this page with a new effective date. The Team launch price returning to list price after 30 Jan 2027 is a scheduled change already described above. You may not use ContriTrack for unlawful purposes, to harass others, to scrape or expose other users' data, or to interfere with the service.",
    ],
  },
];

const CATEGORIES = [
  { id: "all", label: "All Clauses" },
  { id: "billing", label: "Plans & Payments" },
  { id: "usage", label: "Academic Conduct" },
  { id: "api", label: "Developer API" },
  { id: "governance", label: "Hubs & Governance" },
] as const;

export default function TermsPage() {
  const [termsCategory, setTermsCategory] = useState<string>("all");
  const [openId, setOpenId] = useState<string | null>(termsItems[0].id);

  const filteredTerms =
    termsCategory === "all" ? termsItems : termsItems.filter((t) => t.category === termsCategory);

  const selectCategory = (id: string) => {
    setTermsCategory(id);
    const first = id === "all" ? termsItems[0] : termsItems.find((t) => t.category === id);
    setOpenId(first ? first.id : null);
  };

  return (
    <main className="min-h-screen bg-[#11121b] px-5 pb-20 text-white sm:px-8 relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-[#F2C1A3]/10 blur-[200px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-[#CD9FA0]/10 blur-[180px] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <header className="flex items-center justify-between border-b border-white/10 py-5">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-horizontal.svg" alt="ContriTrack" width={160} height={24} className="h-6 w-auto" />
          </Link>
          <Link href="/" className="inline-flex items-center gap-1 text-xs text-[#c5c2ce] transition-colors hover:text-[#F2C1A3]">
            Return to Home <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </header>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid border-b border-white/10 py-12 md:grid-cols-[minmax(0,1fr)_280px] md:items-end md:py-16"
        >
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#F8CCAA]/20 bg-[#F8CCAA]/10 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-[#F8CCAA]">
              <Scale size={12} /> Terms & governance
            </p>
            <h1 className="mt-4 text-4xl font-serif font-light leading-tight sm:text-5xl">
              Terms of Service, <span className="text-[#F8CCAA] italic">clearly stated.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#c5c2ce]">
              The rules for using ContriTrack — plans and pricing, payments and refunds, honest telemetry,
              and how hubs, roles, and the developer API work. Tap any clause to expand it.
            </p>
          </div>
          <p className="text-xs leading-6 text-[#a6a4b1] md:text-right">
            Operated by Manisa Nayak<br />
            Effective January 1, 2027
          </p>
        </motion.section>

        {/* Category Filter */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 pb-4 pt-6 scrollbar-none"
        >
          {CATEGORIES.map((tab) => (
            <button
              key={tab.id}
              onClick={() => selectCategory(tab.id)}
              className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-[10px] font-mono uppercase tracking-wider transition ${
                termsCategory === tab.id
                  ? "bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] font-bold text-[#12131e] shadow-[0_0_18px_rgba(242,193,163,0.35)]"
                  : "border border-white/10 bg-white/[0.02] text-[#8e94a0] hover:border-[#F2C1A3]/40 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </motion.div>

        {/* FAQ-style accordion */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55 }}
          className="mt-8 flex flex-col gap-3"
        >
          {filteredTerms.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border transition-colors duration-300 ${
                  isOpen
                    ? "border-[#F2C1A3]/30 bg-white/[0.045]"
                    : "border-white/[0.07] bg-white/[0.02] hover:border-white/15"
                }`}
              >
                <button
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left md:px-6"
                  aria-expanded={isOpen}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className={`text-[15px] font-light transition-colors ${isOpen ? "text-[#F8CCAA]" : "text-white"}`}>
                      {item.title}
                    </span>
                    <span className="hidden shrink-0 rounded-full border border-[#F8CCAA]/25 bg-[#F8CCAA]/10 px-2.5 py-0.5 font-mono text-[9px] font-semibold text-[#F8CCAA] sm:inline">
                      {item.badge}
                    </span>
                  </span>
                  <ChevronDown
                    size={18}
                    className={`shrink-0 text-[#F2C1A3] transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.22, 0.9, 0.32, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="flex flex-col gap-3 px-5 pb-5 md:px-6">
                        {item.paragraphs.map((para) => (
                          <p key={para} className="text-sm font-light leading-relaxed text-[#c9c4d4]">
                            {para}
                          </p>
                        ))}
                        {item.bullets && (
                          <ul className="mt-1 flex flex-col gap-2">
                            {item.bullets.map((b) => (
                              <li key={b} className="flex items-start gap-2.5 text-sm font-light leading-relaxed text-[#c9c4d4]">
                                <Check size={15} className="mt-0.5 shrink-0 text-[#F2C1A3]" />
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </motion.div>

        {/* Footer Action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          className="mt-10 flex flex-col items-center justify-between gap-4 rounded-3xl border border-[#F2C1A3]/25 bg-gradient-to-br from-[#F2C1A3]/[0.07] to-white/[0.02] px-6 py-8 sm:flex-row"
        >
          <div className="flex items-center gap-2 text-xs font-light text-[#a6a4b1]">
            <ShieldCheck size={15} className="shrink-0 text-[#F8CCAA]" />
            <span>
              Questions about these terms?{" "}
              <a className="text-white underline decoration-[#F2C1A3]/60 underline-offset-4" href="mailto:khushinayak127@gmail.com">
                khushinayak127@gmail.com
              </a>
            </span>
          </div>
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#12131e] shadow-md transition duration-300 hover:shadow-[0_0_18px_rgba(242,193,163,0.4)] sm:w-auto"
          >
            <span>Return to Platform</span>
            <ArrowRight size={14} />
          </Link>
        </motion.div>
      </div>
    </main>
  );
}
