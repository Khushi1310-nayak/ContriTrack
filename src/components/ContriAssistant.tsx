"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, Send, Square, MessageCircleQuestion } from "lucide-react";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

function suggestionsForPath(pathname: string | null): string[] {
  const path = pathname ?? "/";
  if (path.startsWith("/fairness-index")) {
    return [
      "How is the fairness score calculated?",
      "Is fairness proof someone didn't contribute?",
      "What does a low fairness score mean?",
      "How do the score weights work?",
    ];
  }
  if (path.startsWith("/for-professors")) {
    return [
      "How would grading work with ContriTrack?",
      "How do signed PDF reports work?",
      "What does Institution cost?",
      "Is student data private?",
    ];
  }
  if (path.startsWith("/docs")) {
    return [
      "Which plans include the Developer API?",
      "How do API keys and scopes work?",
      "What is the API rate limit?",
      "How do webhooks work?",
    ];
  }
  if (path.startsWith("/demo")) {
    return [
      "What should I try first in this demo?",
      "What is Jain's Fairness Index?",
      "What reports can I generate?",
      "Is there a free plan?",
    ];
  }
  if (path.startsWith("/upgrade")) {
    return [
      "What is the current Team price?",
      "How does renewal work?",
      "Am I auto-charged?",
      "Which plan fits 6 members?",
    ];
  }
  if (path.startsWith("/hubs")) {
    return [
      "Which workspaces can join a hub?",
      "What is the Faculty Oversight hub?",
      "How does Institution pricing work?",
      "How do invites work?",
    ];
  }
  if (path.startsWith("/blog")) {
    return [
      "What is ContriTrack?",
      "How does pricing work?",
      "What is Jain's Fairness Index?",
      "Can I try it before signing up?",
    ];
  }
  return [
    "How does pricing work?",
    "What is Jain's Fairness Index?",
    "How do I connect GitHub?",
    "I'm a student with 5 teammates — which plan fits?",
  ];
}

function followUpSuggestions(messages: ChatMsg[], pathname: string | null): string[] {
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant")?.content ?? "";
  const corpus = `${lastUser}\n${lastAssistant}`.toLowerCase();
  const asked = new Set(messages.filter((m) => m.role === "user").map((m) => m.content.trim().toLowerCase()));
  const pick = (items: string[]) => items.filter((item) => !asked.has(item.trim().toLowerCase())).slice(0, 3);

  if (/refund|duplicate charge|money back/.test(corpus)) {
    return pick(["How does renewal work?", "Which payment methods are accepted?", "What is the current Team price?"]);
  }
  if (/fairness|jain|equal contribution|evenly/.test(corpus)) {
    return pick(["How do I calculate my team's fairness?", "Is fairness proof someone didn't contribute?", "What reports can I generate?"]);
  }
  if (/professor|teacher|faculty|grading|grade/.test(corpus)) {
    return pick(["How do signed PDF reports work?", "What does Institution include?", "Is student data private?"]);
  }
  if (/api|webhook|ct_live|developer key|scope/.test(corpus)) {
    return pick(["Which plans include the Developer API?", "How do API keys and scopes work?", "How do webhooks work?"]);
  }
  if (/github|sync|commit|pull request/.test(corpus)) {
    return pick(["What GitHub data is synced?", "What reports can I generate?", "How do invites work?"]);
  }
  if (/delete|privacy|security|export my data/.test(corpus)) {
    return pick(["Can I export my data?", "How does account deletion work?", "How is my account protected?"]);
  }
  if (/price|cost|pricing|plan|semester|₹|\$/.test(corpus)) {
    return pick(["Is Team enough for 6 people?", "How does the 7-day grace period work?", "Can I try it before signing up?"]);
  }
  return pick(suggestionsForPath(pathname));
}

function safeInternalPath(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || /[\s"'<>\\]/.test(trimmed)) return null;

  let decoded = trimmed;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    return null;
  }
  if (decoded !== trimmed && /%(2f|5c|3a)/i.test(trimmed)) return null;

  const [withoutHash, hash] = decoded.split("#");
  const [path, query] = withoutHash.split("?");

  if (hash !== undefined && !/^[a-z0-9-]+$/.test(hash)) return null;
  if (path === "/" && hash && !["pricing", "features", "how-it-works"].includes(hash)) return null;
  if (query !== undefined) {
    const okUpgrade = path === "/upgrade" && /^plan=(TEAM|INSTITUTION)$/.test(query);
    const okAuth = path === "/auth" && /^mode=(signup|login)$/.test(query);
    if (!okUpgrade && !okAuth) return null;
  }

  const exact = new Set([
    "/",
    "/demo",
    "/faq",
    "/docs",
    "/docs/changelog",
    "/upgrade",
    "/auth",
    "/feedback",
    "/fairness-index",
    "/for-professors",
    "/terms",
    "/privacy",
    "/delete-account",
    "/about",
  ]);
  const prefixes = ["/docs/", "/hubs", "/blog"];
  if (exact.has(path) || prefixes.some((prefix) => path === prefix.replace(/\/$/, "") || path.startsWith(prefix))) {
    return decoded;
  }
  return null;
}

const HIDDEN_PREFIXES = ["/dashboard", "/admin", "/auth", "/verify", "/careers"];

/**
 * Minimal safe rich-text for assistant messages.
 * Supports **bold**, bullet lines, and markdown links to allowlisted
 * internal ContriTrack paths only. No dangerouslySetInnerHTML — text is
 * only ever rendered as React nodes constructed by this component.
 */
function renderInline(text: string, strongClassName: string, keyPrefix: string) {
  const pattern = /(\*\*[^*\n]+\*\*)|(\[([^\]\n]{1,90})\]\(([^)\s]{1,180})\))/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let nodeIndex = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<React.Fragment key={`${keyPrefix}-t${nodeIndex++}`}>{text.slice(lastIndex, match.index)}</React.Fragment>);
    }

    if (match[1]) {
      nodes.push(
        <strong key={`${keyPrefix}-b${nodeIndex++}`} className={strongClassName}>
          {match[1].slice(2, -2)}
        </strong>
      );
    } else if (match[2]) {
      const label = match[3].replace(/\*\*/g, "");
      const href = safeInternalPath(match[4]);
      if (href) {
        nodes.push(
          <a
            key={`${keyPrefix}-a${nodeIndex++}`}
            href={href}
            className="font-medium text-[#F8CCAA] underline decoration-[#F2C1A3]/50 underline-offset-2 hover:text-white transition-colors"
          >
            {label}
          </a>
        );
      } else {
        nodes.push(<React.Fragment key={`${keyPrefix}-x${nodeIndex++}`}>{label}</React.Fragment>);
      }
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(<React.Fragment key={`${keyPrefix}-end`}>{text.slice(lastIndex)}</React.Fragment>);
  }
  return nodes;
}

function renderRichText(text: string, strongClassName: string) {
  const lines = text.split("\n");
  return lines.map((line, lineIndex) => {
    const trimmed = line.trim();
    const isBullet = trimmed.startsWith("- ") || trimmed.startsWith("• ");
    const content = isBullet ? trimmed.slice(2) : line;
    if (!trimmed) return <span key={lineIndex} className="block h-1.5" />;
    return (
      <span key={lineIndex} className={isBullet ? "block pl-1" : "block"}>
        {isBullet && <span className="mr-1.5 text-[#F2C1A3]">•</span>}
        {renderInline(content, strongClassName, `l${lineIndex}`)}
      </span>
    );
  });
}

/**
 * Contri — the friendly ContriTrack guide.
 * Floating assistant on public pages only (landing, pricing anchors, docs,
 * faq, blog surfaces). Answers from the public FAQ knowledge base via
 * /api/assistant/chat with per-visitor daily limits.
 */
export default function ContriAssistant() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      content:
        "Hey! I'm Contri 👋 I can explain ContriTrack — features, the fairness index, pricing, or how to navigate the app. What would you like to know?",
    },
  ]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [followUps, setFollowUps] = useState<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const hidden = HIDDEN_PREFIXES.some((p) => pathname?.startsWith(p));

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  if (hidden) return null;

  const send = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || streaming) return;

    const userMsg: ChatMsg = { role: "user", content: text.slice(0, 2000) };
    // Preserve the full visible conversation in the UI. Only the model
    // request is bounded to the most recent context window, so older
    // messages must never disappear from the chat when the list grows.
    const fullHistory = [...messages, userMsg];
    const apiHistory = fullHistory.slice(-12);
    setMessages([...fullHistory, { role: "assistant", content: "" }]);
    setInput("");
    setStreaming(true);
    setFollowUps([]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiHistory, pagePath: pathname ?? "/" }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || "Contri couldn't answer right now.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let received = "";

      const appendDelta = (delta: string) => {
        received += delta;
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = { role: "assistant", content: received };
          return next;
        });
      };

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith("data:")) continue;
          const payload = trimmed.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const json = JSON.parse(payload) as { t?: string };
            if (json.t) appendDelta(json.t);
          } catch {
            // partial chunk
          }
        }
      }

      if (received.trim()) {
        setFollowUps(
          followUpSuggestions(
            [...fullHistory, { role: "assistant", content: received }],
            pathname
          )
        );
      }

      if (!received.trim()) {
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = {
            role: "assistant",
            content: "Hmm, I couldn't form an answer just now. Try rephrasing — or check the FAQ page for the official answer.",
          };
          return next;
        });
      }
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        setMessages((prev) => {
          const next = [...prev];
          if (!next[next.length - 1]?.content.trim()) {
            next[next.length - 1] = { role: "assistant", content: "Stopped — ask me anything else about ContriTrack." };
          }
          return next;
        });
      } else {
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = {
            role: "assistant",
            content:
              (error as Error).message === "Failed to fetch"
                ? "Connection hiccup — check your network and try again in a moment."
                : (error as Error).message,
          };
          return next;
        });
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
    }
  };

  const stop = () => abortRef.current?.abort();

  return (
    <>
      {/* Floating launcher */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close Contri assistant" : "Ask Contri — ContriTrack guide"}
        className="fixed bottom-5 right-5 z-[60] group flex items-center gap-0 hover:gap-3 rounded-full p-1.5 bg-[#171825]/90 backdrop-blur border border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.5)] transition-all duration-300 hover:border-[#F2C1A3]/40 cursor-pointer"
      >
        <span className="relative shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/icon-tile.png" alt="" width={44} height={44} className="h-11 w-11 rounded-full object-cover" />
          {!open && <span className="absolute inset-0 rounded-full border border-[#F2C1A3]/50 animate-ping [animation-duration:2.4s]" />}
          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-[#171825]" />
        </span>
        <span className="max-w-0 overflow-hidden group-hover:max-w-[120px] transition-all duration-500 whitespace-nowrap text-left">
          <span className="block text-xs font-medium text-white pr-3">Ask Contri</span>
          <span className="block text-[10px] font-light text-[#857C91] pr-3">Pricing · fairness · setup help</span>
        </span>
        {open ? <X size={16} className="text-white mr-2 shrink-0" /> : <MessageCircleQuestion size={16} className="text-white mr-2 shrink-0" />}
      </button>

      {/* Chat panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.32, ease: [0.22, 0.9, 0.32, 1] }}
            className="fixed bottom-24 right-4 sm:right-5 z-[60] w-[min(94vw,400px)] h-[min(72vh,580px)] rounded-3xl border border-white/10 bg-[#141523]/97 backdrop-blur-xl shadow-[0_24px_70px_rgba(0,0,0,0.6)] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-white/[0.06] bg-white/[0.02]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/icon-tile.png" alt="Contri" width={36} height={36} className="h-9 w-9 rounded-xl object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white leading-tight">Contri</p>
                <p className="text-[11px] font-light text-[#857C91] flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 inline-block" />
                  ContriTrack guide · answers from official product facts
                </p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close chat" className="p-1.5 rounded-lg text-[#857C91] hover:text-white hover:bg-white/5 transition cursor-pointer">
                <X size={16} />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3 [scrollbar-width:thin] [scrollbar-color:rgba(248,204,170,0.3)_transparent]">
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`max-w-[86%] px-3.5 py-2.5 rounded-2xl text-[13px] leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "self-end bg-gradient-to-br from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] rounded-br-md font-normal"
                      : "self-start bg-white/[0.05] border border-white/[0.07] text-[#ddd8ea] rounded-bl-md font-light"
                  }`}
                >
                  {m.content
                    ? m.role === "assistant"
                      ? renderRichText(m.content, "font-semibold text-white")
                      : m.content
                    : (
                    <span className="inline-flex gap-1 py-1">
                      {[0, 1, 2].map((d) => (
                        <span key={d} className="h-1.5 w-1.5 rounded-full bg-[#F2C1A3] animate-bounce" style={{ animationDelay: `${d * 0.15}s` }} />
                      ))}
                    </span>
                  )}
                </motion.div>
              ))}

              {!streaming && followUps.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-1">
                  <span className="w-full text-[10px] font-mono uppercase tracking-wider text-[#6f6a7d]">
                    You can also ask
                  </span>
                  {followUps.map((s) => (
                    <button
                      key={s}
                      onClick={() => void send(s)}
                      className="px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-[11px] font-light text-[#c9c4d4] hover:border-[#F2C1A3]/50 hover:text-white transition cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {messages.length <= 1 && !streaming && (
                <div className="flex flex-wrap gap-2 mt-1">
                  {suggestionsForPath(pathname).map((s) => (
                    <button
                      key={s}
                      onClick={() => void send(s)}
                      className="px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-[11px] font-light text-[#c9c4d4] hover:border-[#F2C1A3]/50 hover:text-white transition cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send();
              }}
              className="border-t border-white/[0.06] p-3 bg-white/[0.015]"
            >
              <div className="flex items-end gap-2">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value.slice(0, 2000))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  rows={1}
                  placeholder="Ask about ContriTrack…"
                  className="flex-1 resize-none rounded-2xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm font-light text-white placeholder:text-[#857C91] outline-none focus:border-[#F2C1A3]/50 transition max-h-28"
                />
                {streaming ? (
                  <button
                    type="button"
                    onClick={stop}
                    aria-label="Stop generating"
                    className="shrink-0 h-10 w-10 rounded-full border border-white/15 flex items-center justify-center text-white hover:border-rose-300/50 hover:text-rose-200 transition cursor-pointer"
                  >
                    <Square size={14} />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={!input.trim()}
                    aria-label="Send message"
                    className="shrink-0 h-10 w-10 rounded-full bg-gradient-to-br from-[#F2C1A3] to-[#F8CCAA] text-[#12131e] flex items-center justify-center hover:shadow-[0_0_16px_rgba(242,193,163,0.45)] transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Send size={15} />
                  </button>
                )}
              </div>
              <p className="mt-2 text-center text-[10px] font-light text-[#6f6a7d]">
                Guests get 20 messages/day · Contri can make mistakes — see the <a href="/faq" className="underline underline-offset-2 hover:text-[#F2C1A3]">FAQ</a> for official answers.
              </p>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
