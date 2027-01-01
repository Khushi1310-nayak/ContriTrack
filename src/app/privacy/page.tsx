"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, ChevronDown, ShieldCheck, Sparkles } from "lucide-react";

const sections = [
  {
    title: "Information we collect & process",
    summary: "Account details, workspace content, integrations, payments, and security activity.",
    paragraphs: [
      "Account information includes your name, email address, profile details, and authentication identifiers. You may also provide a phone number (used for SMS verification only if you enable that option), university, avatar, and external profile links.",
      "Workspace information includes projects, tasks, comments, meeting and attendance records, repository metadata, contribution activity, reports you generate, notifications, feedback messages you send us, and — if you apply through Careers — application answers and resumes.",
    ],
    bullets: [
      "GitHub: repositories you connect, plus commits, pull requests, issues, and line-change statistics synced for telemetry. Access tokens are encrypted at rest and never displayed in the interface.",
      "Payments: when a workspace owner pays, Razorpay processes the payment (UPI, cards, netbanking). We store the order/payment identifiers, amount, plan, status, and invoice record — we never store your card details.",
      "Optional features: web-push subscription endpoints if you enable push notifications, developer API keys (stored hashed, never in plain text), and outgoing-webhook URLs configured by your workspace.",
      "AI features: when you request an AI insight or ask the Contri assistant, your question and the relevant workspace context needed to answer it are sent to our AI provider (OpenRouter).",
      "Security & diagnostics: sign-in activity, device/browser details, usage counters for rate limits, and technical error reports (Sentry).",
    ],
  },
  {
    title: "How information is used",
    summary: "To operate accounts, workspaces, integrations, payments, and support.",
    paragraphs: [
      "We use information to authenticate accounts (including optional email/SMS two-factor verification), operate workspaces and reporting, sync GitHub telemetry, deliver email and push notifications, process plan payments and invoices through Razorpay, prevent abuse, enforce rate limits, and troubleshoot the service.",
    ],
    bullets: [
      "We do not sell personal information, and we do not use your workspace data for advertising.",
      "AI-generated summaries are produced from your workspace data — fairness scores and rule-based insights are computed by ContriTrack itself; only the written summary uses a language model.",
      "Do not submit confidential information to an AI feature unless you are authorized to share it with the provider.",
    ],
  },
  {
    title: "Sharing & service providers",
    summary: "Firebase, Supabase, Vercel, GitHub, Razorpay, OpenRouter, Sentry — and people you choose to share with.",
    paragraphs: [
      "ContriTrack uses Firebase Authentication and Firestore profile sync, Supabase-hosted PostgreSQL, Vercel hosting, GitHub, Razorpay for payments, OpenRouter AI services, Sentry diagnostics, and configured email/notification providers. These providers process information only to deliver the features you use and are subject to their own terms and privacy practices.",
    ],
    bullets: [
      "Reports: a generated PDF certificate carries a public /verify link — anyone you share it with can verify that report's contents. Only share report links with people you intend to see them.",
      "Academic hubs: only Institution workspaces explicitly linked by their owner appear in a hub, and project details are limited to approved hub members and members of linked workspaces.",
      "Outgoing webhooks: event payloads are sent only to endpoint URLs your workspace configures.",
      "Legal or safety: we may disclose information if required by law or to protect users and the service from abuse.",
    ],
  },
  {
    title: "Cookies, local storage & tracking",
    summary: "Session sign-in and browser preferences — no advertising trackers.",
    paragraphs: [
      "ContriTrack uses a session cookie to keep you signed in, browser local storage for interface preferences and offline/PWA behavior, and — only if you opt in — a web-push subscription so your browser can receive notifications. We do not use advertising or cross-site tracking cookies.",
    ],
  },
  {
    title: "Retention & deletion",
    summary: "Kept while your account is active; deletion starts a 14-day recovery window, then a purge.",
    paragraphs: [
      "We retain account and workspace information while it is needed to provide the service. Analytics views are limited by plan (30 days on Free, 180 on Team, 365 on Institution).",
      "When you request account deletion, your account is deactivated and an encrypted recovery archive is retained for a 14-day recovery window; a scheduled daily purge then removes the archive and associated records. Payment and invoice records may be retained longer where accounting or legal obligations require it.",
    ],
    bullets: [
      "Provider backups, security logs, or records that must be retained for legal/security reasons may remain for the provider's or applicable retention period.",
      "You can restore your account any time during the 14-day window by signing in again.",
    ],
  },
  {
    title: "Security & your choices",
    summary: "Encryption, optional 2FA, export, disconnect, and deletion controls in Settings.",
    paragraphs: [
      "We use access controls and encryption where implemented — including encrypted GitHub tokens at rest and encrypted backup exports — to protect information. No online service can guarantee absolute security.",
    ],
    bullets: [
      "Enable two-factor authentication (email OTP, or SMS OTP via Firebase) in Settings.",
      "Export an encrypted backup of your data from Settings at any time.",
      "Disconnect GitHub in Settings to remove the stored token immediately.",
      "Request correction or deletion of your information via the feedback page or the email below.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  const [openKey, setOpenKey] = useState<string | null>(sections[0].title);

  const jumpTo = (title: string) => {
    setOpenKey(title);
    setTimeout(
      () => document.getElementById(`privacy-${title}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      60
    );
  };

  return (
    <main className="min-h-screen bg-[#11121b] px-5 pb-20 text-white sm:px-8 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] rounded-full bg-[#F2C1A3]/10 blur-[200px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#CD9FA0]/10 blur-[180px] pointer-events-none" />
      <div className="absolute top-[40%] left-[20%] w-[500px] h-[500px] rounded-full bg-[#525871]/8 blur-[160px] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <header className="flex items-center justify-between border-b border-white/10 py-5">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-horizontal.svg" alt="ContriTrack" width={160} height={24} className="h-6 w-auto" />
          </Link>
          <Link href="/delete-account" className="inline-flex items-center gap-1 text-xs text-[#c5c2ce] transition-colors hover:text-[#F2C1A3]">
            Account deletion <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </header>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="grid gap-8 border-b border-white/10 py-12 md:grid-cols-[minmax(0,1fr)_280px] md:items-end md:py-16"
        >
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#F2C1A3]/20 bg-[#F2C1A3]/10 px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-[#F2C1A3]">
              <ShieldCheck size={12} /> Privacy & data
            </p>
            <h1 className="mt-4 text-4xl font-serif font-light leading-tight sm:text-5xl">
              Privacy Policy, <span className="text-[#F2C1A3] italic">in plain words.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#c5c2ce]">
              A clear guide to the information ContriTrack uses to run your account and team workspace — tap any
              section to expand it.
            </p>
          </div>
          <p className="text-xs leading-6 text-[#a6a4b1] md:text-right">
            Operated by Manisa Nayak<br />
            Effective January 1, 2027
          </p>
        </motion.div>

        <section aria-label="Privacy at a glance" className="grid border-b border-white/10 sm:grid-cols-3 sm:divide-x sm:divide-white/10">
          {[
            ["What", "Profile, workspace, integration & payment records"],
            ["Why", "To provide the features you choose to use"],
            ["Your control", "Export data, disconnect GitHub, or delete your account"],
          ].map(([label, text]) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="border-b border-white/10 py-5 sm:border-b-0 sm:px-5 sm:first:pl-0 sm:last:pr-0"
            >
              <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#F2C1A3]">{label}</p>
              <p className="mt-2 text-sm leading-6 text-white">{text}</p>
            </motion.div>
          ))}
        </section>

        <section className="mt-10 grid gap-8 md:grid-cols-[210px_minmax(0,1fr)] md:gap-14">
          <aside className="hidden md:block">
            <div className="sticky top-8 flex flex-col gap-1">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-[0.1em] text-[#a6a4b1]">Policy sections</p>
              {sections.map((section, index) => (
                <button
                  key={section.title}
                  onClick={() => jumpTo(section.title)}
                  className={`rounded-lg px-3 py-2 text-left text-xs font-light transition cursor-pointer ${
                    openKey === section.title
                      ? "bg-[#F2C1A3]/10 text-[#F8CCAA]"
                      : "text-[#8e94a0] hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  <span className="mr-2 font-mono text-[10px] text-[#F2C1A3]">0{index + 1}</span>
                  {section.title}
                </button>
              ))}
            </div>
          </aside>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55 }}
            className="flex flex-col gap-3"
          >
            {sections.map((section, index) => {
              const isOpen = openKey === section.title;
              return (
                <div
                  key={section.title}
                  id={`privacy-${section.title}`}
                  className={`scroll-mt-28 rounded-2xl border transition-colors duration-300 ${
                    isOpen
                      ? "border-[#F2C1A3]/30 bg-white/[0.045]"
                      : "border-white/[0.07] bg-white/[0.02] hover:border-white/15"
                  }`}
                >
                  <button
                    onClick={() => setOpenKey(isOpen ? null : section.title)}
                    className="flex w-full cursor-pointer items-start justify-between gap-4 px-5 py-4 text-left md:px-6"
                    aria-expanded={isOpen}
                  >
                    <span className="flex items-start gap-4">
                      <span className="mt-0.5 font-mono text-[11px] text-[#F2C1A3]">0{index + 1}</span>
                      <span>
                        <span className={`block text-[15px] font-light transition-colors ${isOpen ? "text-[#F8CCAA]" : "text-white"}`}>
                          {section.title}
                        </span>
                        <span className="mt-0.5 block text-xs font-light leading-relaxed text-[#8e94a0]">{section.summary}</span>
                      </span>
                    </span>
                    <ChevronDown
                      size={18}
                      className={`mt-1 shrink-0 text-[#F2C1A3] transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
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
                        <div className="flex flex-col gap-3 px-5 pb-5 md:px-6 md:pl-[4.25rem]">
                          {section.paragraphs.map((para) => (
                            <p key={para} className="text-sm font-light leading-relaxed text-[#c9c4d4]">
                              {para}
                            </p>
                          ))}
                          {section.bullets && (
                            <ul className="mt-1 flex flex-col gap-2">
                              {section.bullets.map((b) => (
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

            <div className="mt-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-5 py-5 md:px-6">
              <div className="flex items-start gap-3">
                <Sparkles size={16} className="mt-0.5 shrink-0 text-[#F2C1A3]" />
                <p className="text-sm font-light leading-6 text-[#c5c2ce]">
                  Questions about your data? Contact{" "}
                  <a className="text-white underline decoration-[#F2C1A3]/60 underline-offset-4" href="mailto:khushinayak127@gmail.com">
                    khushinayak127@gmail.com
                  </a>{" "}
                  or{" "}
                  <Link className="text-white underline decoration-[#F2C1A3]/60 underline-offset-4" href="/delete-account">
                    request account deletion
                  </Link>
                  .
                </p>
              </div>
            </div>
          </motion.div>
        </section>
      </div>
    </main>
  );
}
