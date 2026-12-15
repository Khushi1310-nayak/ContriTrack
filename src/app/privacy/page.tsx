import type { Metadata } from "next";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { LegalEntrance, LegalReveal } from "@/components/LegalMotion";

export const metadata: Metadata = {
  title: "Privacy Policy | ContriTrack",
  description: "How ContriTrack handles account, workspace, and integration data.",
};

const sections = [
  {
    title: "Information we process",
    summary: "Account details, workspace content, integrations, and security activity.",
    paragraphs: [
      "Account information includes your name, email address, profile details, and authentication identifiers. You may also provide a phone number, university, avatar, and external profile links.",
      "Workspace information includes projects, tasks, comments, meetings, repository metadata, contribution activity, reports, and notifications. Career applications may include contact details, application answers, and resumes.",
      "Security and diagnostic information may include sign-in activity, device or browser details, and technical error reports. Phone numbers are used for SMS verification only when you choose that feature.",
    ],
  },
  {
    title: "How information is used",
    summary: "To operate accounts, collaboration features, integrations, and support.",
    paragraphs: [
      "We use information to authenticate accounts, operate workspaces, provide collaboration and reporting features, connect GitHub repositories, deliver security and notification messages, prevent abuse, and troubleshoot the service.",
      "When you request an AI insight, relevant project and contribution information is sent to OpenRouter to generate that result. Do not submit confidential information to an AI feature unless you are authorized to share it. We do not sell personal information.",
    ],
  },
  {
    title: "Service providers",
    summary: "Firebase, Supabase, Vercel, GitHub, OpenRouter, Sentry, and configured messaging providers.",
    paragraphs: [
      "ContriTrack uses Firebase Authentication and Firestore, Supabase-hosted PostgreSQL, Vercel hosting, GitHub integrations, OpenRouter AI services, Sentry diagnostics, and configured email or notification providers. These providers process information to deliver the features you use and are subject to their own terms and privacy practices.",
      "GitHub access tokens used for repository integration are encrypted before storage.",
    ],
  },
  {
    title: "Retention and deletion",
    summary: "Account deletion starts a 14-day recovery window before the scheduled purge.",
    paragraphs: [
      "We retain account and workspace information while it is needed to provide the service. When you request account deletion, your account is deactivated and an encrypted recovery archive is retained for a 14-day recovery window. A scheduled daily purge removes the archive and associated records after that window.",
      "Information already held in provider backups, security logs, or records that must be retained for legal or security reasons may remain for the provider's or applicable retention period. Contact us if you need information about a specific deletion request.",
    ],
  },
  {
    title: "Security and your choices",
    summary: "Review your profile, export available account data, or request deletion.",
    paragraphs: [
      "We use access controls and encryption where implemented to protect information. No online service can guarantee absolute security. You can review or update available profile settings, export available account data, or request deletion through Settings or the public deletion page.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#11121b] px-5 pb-20 text-white sm:px-8 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] rounded-full bg-[#F2C1A3]/10 blur-[200px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#CD9FA0]/10 blur-[180px] pointer-events-none" />
      <div className="absolute top-[40%] left-[20%] w-[500px] h-[500px] rounded-full bg-[#525871]/8 blur-[160px] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <header className="flex items-center justify-between border-b border-white/10 py-5">
          <Link href="/" className="text-sm font-medium text-white transition-colors hover:text-[#F2C1A3]">
            ContriTrack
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
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#F2C1A3]">Privacy & data</p>
            <h1 className="mt-3 text-4xl font-serif leading-tight sm:text-5xl">Privacy Policy</h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-[#c5c2ce]">
              A clear guide to the information ContriTrack uses to run your account and team workspace.
            </p>
          </div>
          <p className="text-xs leading-6 text-[#a6a4b1] md:text-right">
            Operated by Manisa Nayak<br />
            Effective December 8, 2026
          </p>
        </motion.div>

        <section aria-label="Privacy at a glance" className="grid border-b border-white/10 sm:grid-cols-3 sm:divide-x sm:divide-white/10">
          {[
            ["What", "Profile, workspace, and integration data"],
            ["Why", "To provide the features you choose to use"],
            ["Your control", "Export data or request account deletion"],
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

        <section className="mt-10 grid gap-8 md:grid-cols-[190px_minmax(0,1fr)] md:gap-16">
          <aside className="hidden md:block">
            <p className="sticky top-8 text-[10px] font-medium uppercase tracking-[0.1em] text-[#a6a4b1]">Policy sections</p>
          </aside>
          <div>
            {sections.map((section, index) => (
              <LegalReveal key={section.title} delay={index * 0.04}>
                <motion.details
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="group border-t border-white/10 py-5"
                >
                  <motion.summary
                    initial={{ scale: 0.95 }}
                    animate={{ scale: 1 }}
                    className="flex cursor-pointer list-none items-start justify-between gap-5 [&::-webkit-details-marker]:hidden"
                  >
                    <span>
                      <span className="block text-[10px] font-medium uppercase tracking-[0.1em] text-[#F2C1A3]">0{index + 1}</span>
                      <span className="mt-2 block text-base font-medium text-white">{section.title}</span>
                      <span className="mt-1 block text-sm leading-6 text-[#a6a4b1]">{section.summary}</span>
                    </span>
                    <ChevronDown
                      className="mt-1 shrink-0 text-[#F2C1A3] transition-transform duration-300 group-open:rotate-180"
                      size={18}
                      aria-hidden="true"
                    />
                  </motion.summary>
                  <div className="mt-4 max-w-3xl space-y-3 border-l border-[#F2C1A3]/30 pl-4 text-sm leading-7 text-[#c5c2ce] sm:ml-8">
                    {section.paragraphs.map((paragraph) => (
                      <motion.p
                        key={paragraph}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        {paragraph}
                      </motion.p>
                    ))}
                  </div>
                </motion.details>
              </LegalReveal>
            ))}
            <LegalReveal>
              <motion.section
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="border-y border-white/10 py-6"
              >
                <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#F2C1A3]">Questions</p>
                <p className="mt-2 text-sm leading-6 text-[#c5c2ce]">
                  Contact{" "}
                  <a className="text-white underline decoration-[#F2C1A3]/60 underline-offset-4" href="mailto:khushinayak127@gmail.com">
                    khushinayak127@gmail.com
                  </a>{" "}
                  or{" "}
                  <Link className="text-white underline decoration-[#F2C1A3]/60 underline-offset-4" href="/delete-account">
                    request account deletion
                  </Link>
                  .
                </p>
              </motion.section>
            </LegalReveal>
          </div>
        </section>
      </div>
    </main>
  );
}
