"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Check, Lightbulb, MessageCircle, Send, ShieldCheck, Sparkles } from "lucide-react";

const categories = [
  { value: "idea", label: "An idea", icon: Lightbulb },
  { value: "bug", label: "A bug", icon: Sparkles },
  { value: "usability", label: "Usability", icon: MessageCircle },
  { value: "other", label: "Something else", icon: ArrowUpRight },
] as const;

type SubmissionState = "idle" | "sending" | "sent" | "error";

export default function FeedbackPage() {
  const reduceMotion = useReducedMotion();
  const [category, setCategory] = useState<(typeof categories)[number]["value"]>("idea");
  const [state, setState] = useState<SubmissionState>("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setState("sending");
    setErrorMessage("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = {
      name: formData.get("name"),
      email: formData.get("email"),
      category,
      message: formData.get("message"),
      website: formData.get("website"),
    };

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { success?: boolean; error?: string };

      if (!response.ok || !result.success) {
        setErrorMessage(result.error || "We could not send that just now. Please try again.");
        setState("error");
        return;
      }

      setState("sent");
      form.reset();
      setCategory("idea");
    } catch {
      setErrorMessage("We could not reach the feedback service. Check your connection and try again.");
      setState("error");
    }
  }

  const entrance = reduceMotion ? {} : { initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 } };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#12131e] px-5 pb-16 pt-7 text-white md:px-8 md:pt-10">
      <div className="pointer-events-none absolute inset-0 dot-grid opacity-[0.18]" />
      <div className="pointer-events-none absolute -left-40 top-24 h-[420px] w-[420px] rounded-full bg-[#CD9FA0]/10 blur-[120px]" />
      <div className="pointer-events-none absolute -right-36 top-[28%] h-[500px] w-[500px] rounded-full bg-[#F2C1A3]/[0.08] blur-[150px]" />

      <div className="relative z-10 mx-auto max-w-7xl">
        <header className="flex items-center justify-between">
          <Link href="/" className="group inline-flex items-center gap-2 text-sm text-[#A39BB0] transition hover:text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] transition group-hover:border-[#F2C1A3]/40 group-hover:text-[#F2C1A3]">
              <ArrowLeft size={15} />
            </span>
            Back to ContriTrack
          </Link>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-horizontal.svg" alt="ContriTrack" width={160} height={24} className="h-5 w-auto opacity-90" />
        </header>

        <div className="grid items-start gap-12 pb-10 pt-16 md:gap-16 md:pb-16 md:pt-24 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <motion.section {...entrance} transition={{ duration: 0.7, ease: "easeOut" }} className="relative">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#F2C1A3]/20 bg-[#F2C1A3]/[0.06] px-3.5 py-2 text-[11px] tracking-[0.12em] text-[#F2C1A3]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#F2C1A3] shadow-[0_0_10px_#F2C1A3]" />
              YOUR VOICE SHAPES WHAT&apos;S NEXT
            </div>

            <h1 className="max-w-xl font-serif text-5xl font-normal leading-[1.08] tracking-tight text-white sm:text-6xl">
              Good things grow from <span className="italic text-[#F2C1A3]">honest feedback.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base font-light leading-7 text-[#A39BB0]">
              Tell us what feels great, what could work better, or what you wish ContriTrack could do. Every note goes straight to our team.
            </p>

            <motion.div
              {...(reduceMotion ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } })}
              transition={{ delay: 0.18, duration: 0.6 }}
              className="relative mt-10 max-w-md overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] p-5 backdrop-blur-xl"
            >
              <div className="absolute -right-7 -top-8 h-28 w-28 rounded-full bg-[#F2C1A3]/10 blur-3xl" />
              <div className="relative flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F2C1A3]/20 to-[#CD9FA0]/10 text-[#F2C1A3]">
                  <MessageCircle size={19} />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">A note, straight to our inbox</p>
                  <p className="mt-1.5 text-xs leading-5 text-[#857C91]">Your message is delivered privately by email. We&apos;ll use your email if we need to follow up.</p>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-2 border-t border-white/[0.07] pt-4 text-[11px] text-[#857C91]">
                <ShieldCheck size={14} className="text-[#CD9FA0]" />
                Sent securely · Never shown publicly
              </div>
            </motion.div>

            <div className="mt-7 flex items-center gap-2 text-[11px] text-[#857C91]">
              <span className="flex -space-x-1.5">
                {["#F2C1A3", "#CD9FA0", "#857C91"].map((color) => (
                  <span key={color} style={{ backgroundColor: color }} className="h-2.5 w-2.5 rounded-full ring-2 ring-[#12131e]" />
                ))}
              </span>
              <span>Built with students, for teams that care about fairness.</span>
            </div>
          </motion.section>

          <motion.section
            {...(reduceMotion ? {} : { initial: { opacity: 0, y: 24, scale: 0.99 }, animate: { opacity: 1, y: 0, scale: 1 } })}
            transition={{ delay: 0.08, duration: 0.75, ease: "easeOut" }}
            className="relative"
          >
            <div className="absolute -inset-px rounded-[26px] bg-gradient-to-br from-[#F2C1A3]/25 via-white/[0.04] to-[#CD9FA0]/20 blur-[1px]" />
            <div className="relative rounded-[25px] border border-white/[0.09] bg-[#1b1c2b]/90 p-6 shadow-[0_24px_90px_rgba(0,0,0,0.3)] backdrop-blur-2xl sm:p-9">
              {state === "sent" ? (
                <motion.div
                  {...(reduceMotion ? {} : { initial: { opacity: 0, scale: 0.96 }, animate: { opacity: 1, scale: 1 } })}
                  className="flex min-h-[500px] flex-col items-center justify-center text-center"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F2C1A3]/10 text-[#F2C1A3] shadow-[0_0_50px_rgba(242,193,163,0.12)]">
                    <Check size={28} />
                  </div>
                  <p className="mt-7 text-[11px] uppercase tracking-[0.2em] text-[#CD9FA0]">Message delivered</p>
                  <h2 className="mt-3 font-serif text-3xl text-white">Thank you for making us better.</h2>
                  <p className="mt-3 max-w-sm text-sm leading-6 text-[#A39BB0]">Your feedback is in our inbox. We appreciate you taking the time to help shape ContriTrack.</p>
                  <button type="button" onClick={() => setState("idle")} className="mt-8 rounded-full border border-white/10 px-5 py-2.5 text-xs text-[#F2C1A3] transition hover:border-[#F2C1A3]/40 hover:bg-white/[0.03]">
                    Send another note
                  </button>
                </motion.div>
              ) : (
                <>
                  <div className="mb-7 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.2em] text-[#CD9FA0]">The feedback loop</p>
                      <h2 className="mt-2 font-serif text-2xl text-white sm:text-[28px]">What&apos;s on your mind?</h2>
                    </div>
                    <div className="hidden h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#F2C1A3] sm:flex">
                      <Send size={16} />
                    </div>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <fieldset>
                      <legend className="mb-2.5 text-xs text-[#A39BB0]">What kind of feedback is it?</legend>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {categories.map(({ value, label, icon: Icon }) => (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={category === value}
                            onClick={() => setCategory(value)}
                            className={`flex items-center justify-center gap-2 rounded-xl border px-2.5 py-3 text-[11px] transition duration-200 ${category === value ? "border-[#F2C1A3]/40 bg-[#F2C1A3]/[0.09] text-[#F2C1A3] shadow-[inset_0_0_18px_rgba(242,193,163,0.04)]" : "border-white/[0.07] bg-white/[0.02] text-[#857C91] hover:border-white/15 hover:text-white"}`}
                          >
                            <Icon size={13} /> {label}
                          </button>
                        ))}
                      </div>
                    </fieldset>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-xs text-[#A39BB0]">
                        Your name
                        <input name="name" autoComplete="name" required maxLength={80} placeholder="How should we address you?" className="mt-2 w-full rounded-xl border border-white/[0.08] bg-[#12131e]/70 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-[#5f5b6d] focus:border-[#F2C1A3]/50 focus:ring-2 focus:ring-[#F2C1A3]/10" />
                      </label>
                      <label className="block text-xs text-[#A39BB0]">
                        Email address
                        <input name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-white/[0.08] bg-[#12131e]/70 px-4 py-3.5 text-sm text-white outline-none transition placeholder:text-[#5f5b6d] focus:border-[#F2C1A3]/50 focus:ring-2 focus:ring-[#F2C1A3]/10" />
                      </label>
                    </div>

                    <label className="block text-xs text-[#A39BB0]">
                      Your message
                      <textarea name="message" required minLength={15} maxLength={4000} rows={6} placeholder="Tell us what you think. The more context, the better..." className="mt-2 w-full resize-y rounded-xl border border-white/[0.08] bg-[#12131e]/70 px-4 py-3.5 text-sm leading-6 text-white outline-none transition placeholder:text-[#5f5b6d] focus:border-[#F2C1A3]/50 focus:ring-2 focus:ring-[#F2C1A3]/10" />
                      <span className="mt-2 block text-right text-[10px] text-[#666174]">A little detail helps us act on it.</span>
                    </label>

                    <label aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
                      Leave this field empty
                      <input name="website" tabIndex={-1} autoComplete="off" />
                    </label>

                    {state === "error" && <p role="alert" className="rounded-xl border border-rose-300/20 bg-rose-300/[0.06] px-4 py-3 text-xs leading-5 text-rose-200">{errorMessage}</p>}

                    <div className="flex flex-col gap-3 border-t border-white/[0.07] pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-[10px] leading-5 text-[#716c7e]">By sending this, you agree we can read and respond to your message.</p>
                      <button type="submit" disabled={state === "sending"} className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] px-6 py-3 text-xs font-semibold text-[#12131e] shadow-[0_0_24px_rgba(242,193,163,0.15)] transition duration-300 hover:scale-[1.02] hover:shadow-[0_0_34px_rgba(242,193,163,0.3)] disabled:cursor-wait disabled:opacity-70">
                        {state === "sending" ? "Sending..." : "Send feedback"}
                        <Send size={13} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </motion.section>
        </div>

        <footer className="relative z-10 flex flex-col items-center justify-between gap-3 border-t border-white/[0.06] pt-5 text-[10px] text-[#666174] sm:flex-row">
          <span>© {new Date().getFullYear()} ContriTrack. Made for fairer collaboration.</span>
          <Link href="/" className="transition hover:text-[#F2C1A3]">Return to the landing page <span aria-hidden="true">↗</span></Link>
        </footer>
      </div>
    </main>
  );
}
