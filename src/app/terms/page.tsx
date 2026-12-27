"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronDown, ShieldCheck, Sparkles, CheckCircle2 } from "lucide-react";

const termsItems = [
  {
    id: "fair-use",
    category: "usage",
    badge: "Academic Integrity",
    title: "1. Telemetry Integrity & Anti-Spoofing Policy",
    content:
      "ContriTrack is engineered to facilitate honest, accountable collaboration in university engineering teams. Any intentional manipulation of metrics (such as scripted commit spoofing, automated dummy tasks, or tampering with Jain's Fairness calculations) constitutes a violation of academic honor codes and results in immediate access revocation.",
  },
  {
    id: "api-policy",
    category: "api",
    badge: "60 Req/Min per Key",
    title: "2. Developer REST API & Rate Limiting Guidelines",
    content:
      "External integrations using Bearer tokens (ct_live_...) are strictly bound to a 60 requests/minute rate limiter per token. API credentials are confidential and non-transferable. Attempting to bypass rate limiting, perform unauthorized token harvesting, or overload database endpoints will trigger automatic cryptographic key suspension.",
  },
  {
    id: "hubs-policy",
    category: "governance",
    badge: "Public Observatories",
    title: "3. Academic Hubs Observatory Participation (/hubs)",
    content:
      "Workspaces that link to institutional hubs (e.g., Senior Capstone, AI Research Labs, Open-Source Innovation) consent to public aggregation of project milestones, repository issue resolution speeds, and cross-team fairness benchmarks for educational evaluation and faculty oversight.",
  },
  {
    id: "recovery-policy",
    category: "usage",
    badge: "14-Day Recovery",
    title: "4. Account Deletion & 14-Day Recovery Period",
    content:
      "When an account deletion is requested, the account is deactivated and an encrypted recovery archive is retained for a 14-day recovery window. A scheduled daily purge permanently removes the archive and associated records after that window.",
  },
  {
    id: "roles-policy",
    category: "governance",
    badge: "Workspace Hierarchy",
    title: "5. Multi-Tenant Role Hierarchy & Security Governance",
    content:
      "Workspace Owners and Maintainers are responsible for maintaining team roster integrity, managing 5-minute rolling cryptographic invite codes, and governing repository link bindings. Maintainers agree not to invite unauthorized external parties into private student workspaces.",
  },
  {
    id: "sla-policy",
    category: "governance",
    badge: "Availability Target",
    title: "6. Platform Infrastructure & Availability",
    content:
      "ContriTrack aims for high availability across Next.js 16 App Router, Supabase PostgreSQL, and Firebase Auth infrastructure. This is an aspirational availability target for a student-built platform, not a contractual SLA or financial guarantee, and scheduled maintenance or third-party provider incidents may briefly interrupt service. Maintenance windows will be communicated via in-app notification banners during low-traffic university periods.",
  },
  {
    id: "refund-policy",
    category: "billing",
    badge: "Billing Policy",
    title: "7. Payments, Refunds & Cancellation",
    content:
      "Paid workspace plans are billed per workspace per semester (six months) through Razorpay. If a payment does not activate your plan, contact us and we will activate it or refund the charge in full. Refunds for accidental or duplicate charges can be requested within 7 days of payment; approved refunds return to the original payment method within 5-7 business days. Plans are not auto-renewed. We email the workspace owner 7 days and 1 day before expiry, and every paid plan includes a 7-day grace period after expiry during which plan limits remain active; after grace, the workspace lapses back to Free (your data is kept) unless renewed.",
  },
];

export default function TermsPage() {
  const [termsCategory, setTermsCategory] = useState("all");
  const filteredTerms =
    termsCategory === "all" ? termsItems : termsItems.filter((t) => t.category === termsCategory);

  return (
    <main className="min-h-screen bg-[#11121b] px-5 pb-20 text-white sm:px-8 relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-[#F2C1A3]/10 blur-[200px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-[#CD9FA0]/10 blur-[180px] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <header className="flex items-center justify-between border-b border-white/10 py-5">
          <Link href="/" className="text-sm font-medium text-white transition-colors hover:text-[#F2C1A3]">
            ContriTrack
          </Link>
          <Link href="/" className="inline-flex items-center gap-1 text-xs text-[#c5c2ce] transition-colors hover:text-[#F2C1A3]">
            Return to Home <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </header>

        <section className="grid border-b border-white/10 py-12 md:grid-cols-[minmax(0,1fr)_280px] md:items-end md:py-16">
          <div className="max-w-3xl">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#F8CCAA]">Terms & governance</p>
            <h1 className="mt-3 text-4xl font-serif leading-tight sm:text-5xl">Terms of Service</h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#c5c2ce]">
              Please review our platform operating guidelines to maintain an honest, high-trust, and transparent academic productivity ecosystem.
            </p>
          </div>
          <p className="text-xs leading-6 text-[#a6a4b1] md:text-right">
            Operated by Manisa Nayak<br />
            Effective December 8, 2026
          </p>
        </section>

        {/* Category Filter */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none border-b border-white/10 mb-8"
        >
          {[
            { id: "all", label: "All Clauses" },
            { id: "usage", label: "Academic Conduct" },
            { id: "api", label: "Developer API" },
            { id: "governance", label: "Hubs & Governance" },
            { id: "billing", label: "Payments & Refunds" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTermsCategory(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-[10px] font-mono transition tracking-wider uppercase cursor-pointer shrink-0 ${
                termsCategory === tab.id
                  ? "bg-[#F8CCAA] text-[#12131e] font-bold shadow-lg shadow-[#F8CCAA]/20"
                  : "bg-white/[0.03] text-[#8e94a0] hover:text-white hover:bg-white/[0.06] border border-white/5"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </motion.div>

        {/* Accordion List */}
        <div className="flex flex-col gap-3 max-h-[70vh] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-white/15 scrollbar-track-transparent">
          {filteredTerms.map((item) => {
            const isOpen = true; // Keep all open for readability on a full page
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`rounded-2xl border transition-all duration-300 ${
                  isOpen
                    ? "bg-[#0e1017] border-[#F8CCAA]/40 shadow-[0_4px_25px_rgba(0,0,0,0.6)]"
                    : "bg-white/[0.02] border-white/10 hover:border-white/20"
                }`}
              >
                <div className="p-5 py-4 flex items-start justify-between text-left transition duration-300 cursor-pointer group">
                  <div className="flex items-center gap-2.5 truncate pr-2">
                    <span className="text-white text-xs md:text-[13px] font-semibold group-hover:text-[#F8CCAA] transition">
                      {item.title}
                    </span>
                    <span className="text-[9px] font-mono font-semibold px-2.5 py-0.5 rounded-md bg-[#F8CCAA]/10 border border-[#F8CCAA]/25 text-[#F8CCAA] shrink-0 hidden sm:inline">
                      {item.badge}
                    </span>
                  </div>
                  <ShieldCheck size={16} className="text-[#F8CCAA]/40 group-hover:text-[#F8CCAA] shrink-0" />
                </div>

                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-6 pt-3 text-xs md:text-sm text-slate-200 leading-relaxed font-normal border-t border-white/[0.06]">
                    {item.content}
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </div>

        {/* Footer Action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-6 border-t border-white/5 mt-8"
        >
          <div className="flex items-center gap-2 text-xs text-[#a6a4b1] font-normal">
            <ShieldCheck size={15} className="text-[#F8CCAA] shrink-0" />
            <span className="text-[11px] text-[#a6a4b1]">By using ContriTrack, you agree to maintain honest academic accountability.</span>
          </div>
          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-gradient-to-r from-[#F8CCAA] to-[#F2C1A3] hover:opacity-90 text-[#12131e] text-xs font-bold uppercase tracking-wider transition duration-300 shadow-md cursor-pointer flex items-center justify-center gap-1.5"
          >
            <ArrowUpRight size={14} />
            <span>Return to Platform</span>
          </Link>
        </motion.div>
      </div>
    </main>
  );
}
