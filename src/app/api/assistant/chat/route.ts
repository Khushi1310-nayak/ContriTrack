import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUserFromRequest } from "@/lib/server-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  buildAssistantSystemPrompt,
  findDirectAssistantAnswer,
  findFaqFallbackAnswer,
  isFollowUpQuestion,
  normalizeAssistantPagePath,
} from "@/lib/assistant-knowledge";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 2000;
const GUEST_DAILY_LIMIT = 20;
const USER_DAILY_LIMIT = 100;
const MONTHLY_GLOBAL_LIMIT = 20000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTH_MS = 30 * DAY_MS;

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * POST /api/assistant/chat — Contri, the public ContriTrack guide.
 *
 * Body: { messages: [{ role, content }] } (last must be user)
 * Streams SSE chunks: data: {"t":"..."} ... data: [DONE]
 *
 * Limits (DB-backed buckets, ChatGPT-style):
 * - Guests: 20/day per IP · Signed-in: 100/day per user · Admins: 500/day
 * - Global monthly budget kill-switch: 20,000 messages/month
 * System prompt is built from public FAQ data only (lib/assistant-knowledge).
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as { messages?: unknown; pagePath?: unknown } | null;
    const pagePath = normalizeAssistantPagePath(typeof body?.pagePath === "string" ? body.pagePath : null);
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];

    const messages: ChatMessage[] = [];
    for (const m of rawMessages.slice(-MAX_MESSAGES)) {
      const item = m as Partial<ChatMessage>;
      if ((item.role === "user" || item.role === "assistant") && typeof item.content === "string") {
        const content = item.content.trim();
        if (content) messages.push({ role: item.role, content: content.slice(0, MAX_MESSAGE_CHARS) });
      }
    }

    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) {
      return NextResponse.json({ success: false, error: "A message is required." }, { status: 400 });
    }

    const authUser = await getAuthenticatedUserFromRequest(request).catch(() => null);
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

    // Global monthly budget kill-switch (protects against runaway costs).
    const global = await checkRateLimit("assistant:global", MONTHLY_GLOBAL_LIMIT, MONTH_MS);
    if (!global.allowed) {
      return NextResponse.json(
        { success: false, error: "Contri has reached this month's message budget. Please use the FAQ / Feedback pages." },
        { status: 503 }
      );
    }

    // Per-visitor daily limits.
    const daily = authUser
      ? await checkRateLimit(`assistant:user:${authUser.uid}`, authUser.isAdmin ? 500 : USER_DAILY_LIMIT, DAY_MS)
      : await checkRateLimit(`assistant:ip:${ip}`, GUEST_DAILY_LIMIT, DAY_MS);
    if (!daily.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: authUser
            ? "You've reached today's Contri message limit (100/day). It resets tomorrow — the FAQ still has answers meanwhile."
            : "You've reached today's guest limit for Contri (20/day). Create a free account for a higher limit, or check the FAQ.",
        },
        { status: 429, headers: { "Retry-After": String(daily.retryAfterSeconds) } }
      );
    }

    // Smart core: retrieve intent-relevant FAQs and use deterministic,
    // dynamically generated answers for high-confidence simple questions.
    // Follow-ups go to the LLM with recent-user context so references like
    // "what about Team?" resolve correctly. Direct answers still pass the
    // daily/global limits above, and skip model spend when safe.
    const recentUserText = messages
      .filter((m) => m.role === "user")
      .slice(-3)
      .map((m) => m.content)
      .join("\n");
    const directAnswer =
      messages.length <= 2 && !isFollowUpQuestion(lastUser.content)
        ? findDirectAssistantAnswer(lastUser.content)
        : null;
    const systemPrompt = buildAssistantSystemPrompt({
      userText: recentUserText,
      pagePath,
    });
    const apiKey = process.env.OPENROUTER_API_KEY;

    // Model order: explicit ASSISTANT_MODEL first, then free Gemma variants.
    // Upstream calls are NON-streaming on purpose: the :free streaming
    // endpoints rate-limit aggressively (429s observed live), while plain
    // completions succeed. We simulate streaming to the client word-by-word
    // for the same typing UX. Fallbacks cover per-model 429 windows.
    // Free-tier reality (verified live): Gemma variants 429 often, Nemotron
    // Lightning answers consistently but reasons internally first — hence
    // max_tokens 900 below. Chain: explicit ASSISTANT_MODEL, then Lightning,
    // then the two Gemmas. Empty content counts as failure -> next model.
    const modelsToTry = Array.from(
      new Set(
        [
          process.env.ASSISTANT_MODEL,
          "nvidia/nemotron-3.5-lightning:free",
          "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
          "google/gemma-4-26b-a4b-it:free",
          "google/gemma-4-31b-it:free",
          "z-ai/glm-5.3:free",
          "prime-intellect/intellect-4:free",
          "particle-ai/particle-1:free",
        ].filter((m): m is string => Boolean(m))
      )
    );

    let answerText: string | null = directAnswer;
    for (const model of !answerText && apiKey ? modelsToTry : []) {
      try {
        const attempt = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "X-Title": "ContriTrack Assistant",
            "HTTP-Referer": "https://www.contritrack.app",
          },
          body: JSON.stringify({
            model,
            stream: false,
            temperature: 0.3,
            max_tokens: 900,
            messages: [
              { role: "system", content: systemPrompt },
              ...messages,
            ],
          }),
        });

        if (!attempt.ok) {
          console.warn(`Assistant model ${model} unavailable (${attempt.status}), trying next fallback.`);
          continue;
        }

        const json = (await attempt.json().catch(() => null)) as {
          choices?: Array<{ message?: { content?: string } }>;
        } | null;
        const content = json?.choices?.[0]?.message?.content?.trim();
        if (content) {
          answerText = content;
          break;
        }
        console.warn(`Assistant model ${model} returned empty content, trying next fallback.`);
      } catch (error) {
        console.warn(`Assistant upstream fetch failed for ${model}:`, error);
      }
    }

    if (!answerText) {
      // Every upstream model failed (free-tier 429 burst): answer from the
      // FAQ knowledge base directly so common questions still get answers.
      const fallback = findFaqFallbackAnswer(recentUserText);
      if (fallback) {
        answerText = fallback;
      } else {
        return NextResponse.json(
          { success: false, error: "Contri couldn't answer right now. Try the FAQ page, or ask again in a minute." },
          { status: 502 }
        );
      }
    }

    const encoder = new TextEncoder();
    const words = answerText.split(/(\s+)/); // keep whitespace tokens intact
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for (let i = 0; i < words.length; i += 2) {
            const chunk = words.slice(i, i + 2).join("");
            if (chunk) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ t: chunk })}\n\n`));
            }
            await new Promise((resolve) => setTimeout(resolve, 18));
          }
        } catch (error) {
          console.warn("Assistant synthetic stream interrupted:", error);
        } finally {
          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          controller.close();
        }
      },
    });

    return new NextResponse(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Assistant route error:", error);
    return NextResponse.json({ success: false, error: "Contri ran into a problem. Please try again." }, { status: 500 });
  }
}
