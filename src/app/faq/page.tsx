"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ChevronDown,
  ArrowRight,
  Rocket,
  Users,
  Github,
  FileText,
  CreditCard,
  ShieldCheck,
  LifeBuoy,
  Check,
  Sparkles,
  MessageCircleQuestion,
} from "lucide-react";
import { FAQ_CATEGORIES, ALL_FAQS } from "@/lib/faq-data";

const CATEGORY_ICONS: Record<string, typeof Rocket> = {
  "getting-started": Rocket,
  teams: Users,
  "github-fairness": Github,
  "reports-ai": FileText,
  pricing: CreditCard,
  "privacy-security": ShieldCheck,
  troubleshooting: LifeBuoy,
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: ALL_FAQS.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: [...item.a, ...(item.bullets ?? [])].join(" "),
    },
  })),
};

export default function FaqPage() {
  const [query, setQuery] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(FAQ_CATEGORIES[0].questions[0].q);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return FAQ_CATEGORIES;
    return FAQ_CATEGORIES.map((cat) => ({
      ...cat,
      questions: cat.questions.filter((item) =>
        [item.q, ...item.a, ...(item.bullets ?? [])].join(" ").toLowerCase().includes(needle)
      ),
    })).filter((cat) => cat.questions.length > 0);
  }, [query]);

  const resultCount = filtered.reduce((n, c) => n + c.questions.length, 0);
  const searching = query.trim().length > 0;

  return (
    <main className="min-h-screen bg-[#11121b] text-white relative overflow-hidden">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      {/* Ambient glows */}
      <div className="absolute top-[-10%] left-[-10%] w-[700px] h-[700px] rounded-full bg-[#F2C1A3]/10 blur-[200px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[#CD9FA0]/10 blur-[180px] pointer-events-none" />

      {/* Top bar */}
      <header className="relative z-10 max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-horizontal.svg" alt="ContriTrack" width={160} height={24} className="h-6 w-auto" />
        </Link>
        <nav className="flex items-center gap-3 text-xs font-light">
          <Link href="/demo" className="hidden sm:inline text-[#857C91] hover:text-white transition">Live demo</Link>
          <Link
            href="/auth?mode=signup"
            className="px-4 py-2 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] font-semibold hover:shadow-[0_0_18px_rgba(242,193,163,0.4)] transition"
          >
            Create free account
          </Link>
        </nav>
      </header>

      <div className="relative z-10 max-w-4xl mx-auto px-6 pb-24">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center pt-8 pb-10"
        >
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F2C1A3]/10 border border-[#F2C1A3]/20 text-[10px] font-medium text-[#F2C1A3] uppercase tracking-wider">
            <MessageCircleQuestion size={12} /> Frequently asked questions
          </span>
          <h1 className="mt-6 text-5xl md:text-6xl font-light font-serif tracking-tight leading-[1.05]">
            Questions, <span className="text-[#F2C1A3] italic">answered.</span>
          </h1>
          <p className="mt-5 max-w-2xl mx-auto text-[#857C91] text-base leading-relaxed">
            Everything students and professors usually ask about ContriTrack — getting started,
            fairness scoring, pricing, privacy, and the fixes that save the demo day.
          </p>

          {/* Search */}
          <div className="mt-8 max-w-xl mx-auto">
            <label className="relative block">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#857C91]" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search answers — try 'fairness', 'refund' or 'invite'…"
                className="w-full rounded-full border border-white/10 bg-white/[0.03] py-3.5 pl-11 pr-4 text-sm font-light text-white placeholder:text-[#857C91] outline-none focus:border-[#F2C1A3]/50 focus:bg-white/[0.05] transition"
              />
            </label>
            {searching && (
              <p className="mt-3 text-xs font-light text-[#857C91]">
                {resultCount} {resultCount === 1 ? "answer" : "answers"} found
                <button onClick={() => setQuery("")} className="ml-2 text-[#F2C1A3] underline underline-offset-4 hover:text-[#F8CCAA]">Clear search</button>
              </p>
            )}
          </div>

          {/* Category jumps */}
          {!searching && (
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {FAQ_CATEGORIES.map((cat) => (
                <a
                  key={cat.id}
                  href={`#faq-${cat.id}`}
                  className="px-3.5 py-1.5 rounded-full border border-white/10 bg-white/[0.02] text-xs font-light text-[#857C91] hover:text-white hover:border-[#F2C1A3]/40 transition"
                >
                  {cat.label}
                </a>
              ))}
            </div>
          )}
        </motion.div>

        {/* Categories + accordion */}
        {filtered.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="text-center py-16">
            <p className="font-serif text-2xl font-light">No answers match “{query}” — yet.</p>
            <p className="text-sm text-[#857C91] font-light mt-3">
              Try a shorter word, or ask us directly on the <Link href="/feedback" className="text-[#F2C1A3] underline underline-offset-4">feedback page</Link>.
            </p>
          </motion.div>
        ) : (
          filtered.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id] ?? FileText;
            return (
              <motion.section
                key={cat.id}
                id={`faq-${cat.id}`}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.55 }}
                className="scroll-mt-28 mb-12"
              >
                <div className="flex items-center gap-3 mb-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F2C1A3]/10 border border-[#F2C1A3]/20 text-[#F2C1A3]">
                    <Icon size={16} />
                  </span>
                  <h2 className="font-serif text-2xl font-light">{cat.label}</h2>
                  <span className="font-mono text-[10px] text-[#857C91] border border-white/10 rounded-full px-2 py-0.5">{cat.questions.length} questions</span>
                </div>

                <div className="flex flex-col gap-3">
                  {cat.questions.map((item) => {
                    const key = `${cat.id}:${item.q}`;
                    const isOpen = openKey === key;
                    return (
                      <div
                        key={key}
                        className={`rounded-2xl border transition-colors duration-300 ${
                          isOpen ? "border-[#F2C1A3]/30 bg-white/[0.045]" : "border-white/[0.07] bg-white/[0.02] hover:border-white/15"
                        }`}
                      >
                        <button
                          onClick={() => setOpenKey(isOpen ? null : key)}
                          className="w-full flex items-center justify-between gap-4 text-left px-5 md:px-6 py-4 cursor-pointer"
                          aria-expanded={isOpen}
                        >
                          <span className={`text-[15px] font-light transition-colors ${isOpen ? "text-[#F8CCAA]" : "text-white"}`}>
                            {item.q}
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
                              <div className="px-5 md:px-6 pb-5 flex flex-col gap-3">
                                {item.a.map((para, i) => (
                                  <p key={i} className="text-sm font-light leading-relaxed text-[#c9c4d4]">{para}</p>
                                ))}
                                {item.bullets && (
                                  <ul className="flex flex-col gap-2 mt-1">
                                    {item.bullets.map((b) => (
                                      <li key={b} className="flex items-start gap-2.5 text-sm font-light leading-relaxed text-[#c9c4d4]">
                                        <Check size={15} className="text-[#F2C1A3] shrink-0 mt-0.5" />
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
                </div>
              </motion.section>
            );
          })
        )}

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6 }}
          className="mt-4 rounded-3xl border border-[#F2C1A3]/25 bg-gradient-to-br from-[#F2C1A3]/[0.07] to-white/[0.02] px-6 py-10 text-center"
        >
          <Sparkles size={20} className="text-[#F2C1A3] mx-auto mb-4" />
          <h2 className="font-serif text-3xl font-light">Still curious?</h2>
          <p className="text-sm font-light text-[#857C91] leading-relaxed mt-3 max-w-md mx-auto">
            Click through the read-only demo workspace — or start your own team in two minutes, free.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/demo"
              className="px-5 py-2.5 rounded-full border border-white/15 text-xs font-medium text-white hover:border-[#F2C1A3]/50 transition"
            >
              Try the live demo
            </Link>
            <Link
              href="/auth?mode=signup"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] text-xs font-semibold hover:shadow-[0_0_18px_rgba(242,193,163,0.4)] transition"
            >
              Create free account <ArrowRight size={13} />
            </Link>
          </div>
        </motion.div>

        <footer className="mt-14 pt-6 border-t border-white/[0.06] text-center text-xs font-light text-[#857C91]">
          © <span suppressHydrationWarning>{new Date().getFullYear()}</span> ContriTrack · <Link href="/privacy" className="hover:text-white transition">Privacy</Link> · <Link href="/terms" className="hover:text-white transition">Terms</Link> · <Link href="/" className="hover:text-white transition">Home</Link>
        </footer>
      </div>
    </main>
  );
}
