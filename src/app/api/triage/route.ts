import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_BULK_MESSAGES, MAX_MESSAGE_LENGTH } from "@/lib/constants";
import { getErrorMessage } from "@/lib/http";
import { runTriageBatch } from "@/lib/pipeline/orchestrator";

export const runtime = "edge";

const TriageRequestSchema = z.object({
  messages: z
    .array(z.string().trim().min(1).max(MAX_MESSAGE_LENGTH))
    .min(1)
    .max(MAX_BULK_MESSAGES),
});

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch (err: unknown) {
    return NextResponse.json(
      { error: `Invalid JSON body: ${getErrorMessage(err)}` },
      { status: 400 }
    );
  }

  const parsed = TriageRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Request must include a non-empty 'messages' array of strings (max 50 items).",
      },
      { status: 400 }
    );
  }

  try {
    const result = await runTriageBatch(parsed.data.messages, [], {
      apiKey: process.env.GEMINI_API_KEY,
    });

    const usedFallback = result.queue.some((card) => card.source === "fallback");

    return NextResponse.json(result, {
      status: 200,
      headers: usedFallback ? { "X-Fallback-Data": "true" } : undefined,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: getErrorMessage(err) },
      { status: 500 }
    );
  }
}
