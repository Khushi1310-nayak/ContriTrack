import type { Metadata } from "next";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Mail } from "lucide-react";
import { LegalEntrance, LegalReveal } from "@/components/LegalMotion";

export const metadata: Metadata = {
  title: "Request Account Deletion | ContriTrack",
  description: "Request deletion of your ContriTrack account and associated data.",
};

const deletionEmail = "khushinayak127@gmail.com";
const deletionSubject = encodeURIComponent("ContriTrack account deletion request");
const deletionBody = encodeURIComponent(
  "Please delete my ContriTrack account and associated data. My account email address is: "
);

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-[#11121b] px-5 pb-20 text-white sm:px-8 relative overflow-hidden">
      {/* Ambient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] rounded-full bg-[#F2C1A3]/8 blur-[200px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#CD9FA0]/8 blur-[180px] pointer-events-none" />

      <div className="relative z-10 max-w-6xl mx-auto">
        <header className="flex items-center justify-between border-b border-white/10 py-5">
          <Link href="/" className="text-sm font-medium text-white transition-colors hover:text-[#F2C1A3]">
            ContriTrack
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
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#F2C1A3]">Account controls</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-serif leading-tight sm:text-5xl">Delete your ContriTrack account</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-[#c5c2ce]">
            Choose the path that works for you. We&rsquo;ll deactivate the account when deletion is initiated and explain what remains during recovery.
          </p>
        </motion.div>

        <section aria-label="Choose a deletion method" className="grid border-b border-white/10 md:grid-cols-2 md:divide-x md:divide-white/10">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="py-7 md:pr-10"
          >
            <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#F2C1A3]">You can sign in</p>
            <h2 className="mt-2 text-lg font-medium">Delete from account settings</h2>
            <p className="mt-2 max-w-md text-sm leading-6 text-[#a6a4b1]">
              Sign in, open Settings, choose Delete Account, and confirm the request. You can restore the account during the recovery window.
            </p>
            <Link
              href="/auth?mode=login"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#F2C1A3] px-5 text-sm font-semibold text-[#12131e] transition-colors hover:bg-[#F8CCAA]"
            >
              <ArrowLeft size={15} aria-hidden="true" /> Sign in to continue
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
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

        <section className="mt-10 grid gap-8 md:grid-cols-[190px_minmax(0,1fr)] md:gap-16">
          <LegalReveal>
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-[#a6a4b1]">After your request</p>
              <h2 className="mt-2 text-xl font-serif">A clear timeline</h2>
            </div>
          </LegalReveal>
          <div>
            {[
              ["01", "Access is deactivated", "Your account is deactivated and active profile and workspace associations are removed."],
              ["02", "14-day recovery window", "An encrypted archive is retained during this period so an eligible account can be restored."],
              ["03", "Scheduled permanent purge", "A daily purge removes the archive and associated records after the recovery window ends."],
            ].map(([number, title, description], index) => (
              <LegalReveal key={number} delay={index * 0.06}>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="grid grid-cols-[36px_minmax(0,1fr)] gap-4 border-t border-white/10 py-5"
                >
                  <span className="pt-0.5 text-xs font-medium text-[#F2C1A3]">{number}</span>
                  <div>
                    <h3 className="text-sm font-medium text-white">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-[#a6a4b1]">{description}</p>
                  </div>
                </motion.div>
              </LegalReveal>
            ))}
            <details className="group border-y border-white/10 py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-white [&::-webkit-details-marker]:hidden">
                Retention exceptions
                <span className="text-xs text-[#F2C1A3] transition-transform group-open:rotate-180">⌄</span>
              </summary>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-[#a6a4b1]">
                Information in provider backups, security logs, or records that must be retained for legal or security reasons may remain for the applicable retention period. For help, email{" "}
                <a className="text-white underline decoration-[#F2C1A3]/60 underline-offset-4" href={`mailto:${deletionEmail}`}>
                  {deletionEmail}
                </a>
                .
              </p>
            </details>
          </div>
        </section>
      </div>
    </main>
  );
}
