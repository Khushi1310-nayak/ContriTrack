"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Check, ChevronDown, Mail, ShieldCheck } from "lucide-react";

const deletionEmail = "khushinayak127@gmail.com";
const deletionSubject = encodeURIComponent("ContriTrack account deletion request");
const deletionBody = encodeURIComponent(
  "Please delete my ContriTrack account and associated data. My account email address is: "
);

const timelineItems = [
  {
    number: "01",
    title: "Access is deactivated immediately",
    summary: "Your profile is archived, memberships end, and owned workspaces are deleted.",
    paragraphs: [
      "The moment you confirm deletion in Settings, your account is deactivated and your live profile, security settings, contribution metrics, API keys, and backups are removed from active use. An encrypted archive of your data is stored privately for possible recovery.",
      "Workspaces you own are deleted as part of the request — export anything your team needs beforehand. In workspaces owned by others, your membership ends: tasks you created or owned become unassigned, and your comments and activity are no longer attributed to your account, though the team's records remain for them.",
    ],
  },
  {
    number: "02",
    title: "14-day recovery window",
    summary: "Changed your mind? Sign in again within 14 days to restore everything.",
    paragraphs: [
      "During the 14 days after your request, the encrypted recovery archive is retained so the account can be fully restored — profile, memberships, owned workspaces, tasks, meetings, reports, and connections. You will receive a confirmation email with the exact recovery deadline.",
      "To restore, simply sign in with the same email during the window and choose to restore your account when prompted.",
    ],
  },
  {
    number: "03",
    title: "Permanent purge after day 14",
    summary: "The next scheduled daily purge removes the archive for good.",
    paragraphs: [
      "Once the recovery window ends, the next scheduled daily purge permanently removes the recovery archive and associated records. After that point restoration is no longer possible.",
    ],
    bullets: [
      "Information in provider backups, security logs, or records that must be retained for legal, security, or accounting reasons (for example, payment/invoice records) may remain for the applicable retention period.",
      "If you email us instead of using Settings, the timeline starts when we verify and process your request — always email from the address registered to your account, and never include your password or sign-in codes.",
    ],
  },
  {
    number: "04",
    title: "What about paid plans?",
    summary: "Plans belong to the workspace — deletion is not a refund.",
    paragraphs: [
      "Paid plans are per workspace, not per personal account. Deleting your account does not automatically cancel or refund a workspace payment, and workspaces you own are deleted as part of the request (see step 01).",
      "For an accidental or duplicate charge, refunds are covered by our Terms of Service — request one within 7 days of payment via the feedback page. If you are a member (not owner) of a paid workspace, deleting your account does not affect the workspace or its plan for the remaining members.",
    ],
  },
];

export default function DeleteAccountPage() {
  const [openKey, setOpenKey] = useState<string | null>(timelineItems[0].title);

  return (
    <main className="min-h-screen bg-[#11121b] px-5 pb-20 text-white sm:px-8 relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] rounded-full bg-[#F2C1A3]/8 blur-[200px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#CD9FA0]/8 blur-[180px] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <header className="flex items-center justify-between border-b border-white/10 py-5">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/logo-horizontal.svg" alt="ContriTrack" width={160} height={24} className="h-6 w-auto" />
          </Link>
          <Link href="/privacy" className="inline-flex items-center gap-1 text-xs text-[#c5c2ce] transition-colors hover:text-[#F2C1A3]">
            Privacy policy <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </header>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl border-b border-white/10 py-12 sm:py-16"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-[#F2C1A3]/20 bg-[#F2C1A3]/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#F2C1A3]">
            <ShieldCheck size={12} /> Account controls
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl font-serif font-light leading-tight sm:text-5xl">
            Delete your ContriTrack <span className="text-[#F2C1A3] italic">account</span>
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-[#c5c2ce]">
            Choose the path that works for you. We&rsquo;ll deactivate the account when deletion is initiated,
            keep an encrypted recovery archive for 14 days, and show you exactly what happens at each step below.
          </p>
        </motion.div>

        <section aria-label="Choose a deletion method" className="grid border-b border-white/10 md:grid-cols-2 md:divide-x md:divide-white/10">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            whileHover={{ y: -3 }}
            className="py-7 md:pr-10"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#F2C1A3]">You can sign in</p>
            <h2 className="mt-2 text-lg font-medium">Delete from account settings</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#a6a4b1]">
              Sign in, open Settings, choose Delete Account, and confirm the request. You can restore the account during the recovery window.
            </p>
            <Link
              href="/auth?mode=login"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] px-5 text-sm font-semibold text-[#12131e] transition hover:shadow-[0_0_18px_rgba(242,193,163,0.4)]"
            >
              <ArrowLeft size={15} aria-hidden="true" /> Sign in to continue
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            whileHover={{ y: -3 }}
            className="border-t border-white/10 py-7 md:border-t-0 md:pl-10"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#F2C1A3]">You can&rsquo;t sign in</p>
            <h2 className="mt-2 text-lg font-medium">Request help by email</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#a6a4b1]">
              Email us from the address registered to your account so we can verify the request. Never include your password or sign-in codes.
            </p>
            <a
              href={`mailto:${deletionEmail}?subject=${deletionSubject}&body=${deletionBody}`}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/15 px-5 text-sm font-medium text-white transition-colors hover:border-[#F2C1A3]/60 hover:text-[#F2C1A3]"
            >
              <Mail size={15} aria-hidden="true" /> Email deletion request
            </a>
          </motion.div>
        </section>

        <section className="mt-10 grid gap-8 md:grid-cols-[210px_minmax(0,1fr)] md:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5 }}
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#a6a4b1]">After your request</p>
            <h2 className="mt-2 font-serif text-2xl font-light">
              A clear <span className="text-[#F2C1A3] italic">timeline</span>
            </h2>
            <p className="mt-3 text-sm font-light leading-relaxed text-[#857C91]">
              Tap any step to expand it — including what happens to workspaces you own and any paid plan.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.55 }}
            className="flex flex-col gap-3"
          >
            {timelineItems.map((item) => {
              const isOpen = openKey === item.title;
              return (
                <div
                  key={item.title}
                  className={`rounded-2xl border transition-colors duration-300 ${
                    isOpen
                      ? "border-[#F2C1A3]/30 bg-white/[0.045]"
                      : "border-white/[0.07] bg-white/[0.02] hover:border-white/15"
                  }`}
                >
                  <button
                    onClick={() => setOpenKey(isOpen ? null : item.title)}
                    className="flex w-full cursor-pointer items-start justify-between gap-4 px-5 py-4 text-left md:px-6"
                    aria-expanded={isOpen}
                  >
                    <span className="flex items-start gap-4">
                      <span className="mt-0.5 font-mono text-[11px] text-[#F2C1A3]">{item.number}</span>
                      <span>
                        <span className={`block text-[15px] font-light transition-colors ${isOpen ? "text-[#F8CCAA]" : "text-white"}`}>
                          {item.title}
                        </span>
                        <span className="mt-0.5 block text-xs font-light leading-relaxed text-[#8e94a0]">{item.summary}</span>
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

            <div className="mt-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-5 py-5 md:px-6">
              <p className="text-sm font-light leading-6 text-[#c5c2ce]">
                Still unsure? Email{" "}
                <a className="text-white underline decoration-[#F2C1A3]/60 underline-offset-4" href={`mailto:${deletionEmail}`}>
                  {deletionEmail}
                </a>{" "}
                from your account address and we&rsquo;ll walk you through it — nothing is purged before the 14-day
                window ends.
              </p>
            </div>
          </motion.div>
        </section>
      </div>
    </main>
  );
}
