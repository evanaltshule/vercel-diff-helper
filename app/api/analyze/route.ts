import { streamText, stepCountIs, convertToModelMessages } from "ai";
import { openai } from "@ai-sdk/openai";
import { NextRequest } from "next/server";
import { parsePRUrl } from "@/lib/parse-pr-url";
import { buildTools } from "@/lib/tools";
import { buildSystemPrompt } from "@/lib/prompts";

export const maxDuration = 60;

const ANALYSIS_TIMEOUT_MS = 55_000;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 1000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }

  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

function extractTextFromParts(parts: any[]): string {
  return (parts ?? [])
    .filter((p: any) => p.type === "text")
    .map((p: any) => p.text as string)
    .join("");
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

  if (!checkRateLimit(ip)) {
    return new Response(
      JSON.stringify({ error: "Rate limit exceeded. Try again in a minute." }),
      { status: 429, headers: { "Content-Type": "application/json" } }
    );
  }

  let uiMessages: any[];
  try {
    const body = await req.json();
    uiMessages = body.messages ?? [];
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!uiMessages.length) {
    return new Response(JSON.stringify({ error: "No messages provided" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const modelMessages = await convertToModelMessages(uiMessages);

  if (uiMessages.length === 1) {
    const firstMsgText = extractTextFromParts(uiMessages[0]?.parts);

    let parsed;
    try {
      parsed = parsePRUrl(firstMsgText);
    } catch (err: any) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const { owner, repo, number } = parsed;
    const tools = buildTools(owner, repo, number);
    const system = buildSystemPrompt({ owner, repo, prNumber: number });
    let stepIndex = 0;

    const result = streamText({
      model: openai("gpt-4o"),
      system,
      messages: modelMessages,
      tools,
      stopWhen: stepCountIs(6),
      abortSignal: AbortSignal.timeout(ANALYSIS_TIMEOUT_MS),
      onStepFinish: ({ toolCalls, toolResults, usage, finishReason }) => {
        stepIndex++;

        console.log(
          JSON.stringify({
            event: "analysis_step_complete",
            owner,
            repo,
            prNumber: number,
            stepIndex,
            toolCallCount: toolCalls.length,
            toolResultCount: toolResults.length,
            toolNames: toolCalls.map((call) => call.toolName),
            usage,
            finishReason,
            timestamp: new Date().toISOString(),
          })
        );
      },
      onFinish: ({ usage, finishReason }) => {
        console.log(
          JSON.stringify({
            event: "analysis_complete",
            owner,
            repo,
            prNumber: number,
            stepCount: stepIndex,
            timeoutMs: ANALYSIS_TIMEOUT_MS,
            usage,
            finishReason,
            timestamp: new Date().toISOString(),
          })
        );
      },
    });

    return result.toUIMessageStreamResponse();
  }

  const result = streamText({
    model: openai("gpt-4o"),
    messages: modelMessages,
    stopWhen: stepCountIs(1),
  });

  return result.toUIMessageStreamResponse();
}
