import { z } from "zod";
import { GEMINI_MODEL_CASCADE } from "../constants";
import { getErrorMessage } from "../http";
import {
  buildBulkExtractorPrompt,
  buildExtractorPrompt,
  BULK_EXTRACTOR_SYSTEM_PROMPT,
  EXTRACTOR_SYSTEM_PROMPT,
  GEMINI_BULK_EXTRACTION_RESPONSE_SCHEMA,
  GEMINI_EXTRACTION_RESPONSE_SCHEMA,
} from "../prompts/v1/triagePrompts";
import {
  extractDeterministic,
  hasSuspiciousSignals,
  type ExtractionResult,
} from "./deterministicExtractor";

export { extractDeterministic, type ExtractionResult } from "./deterministicExtractor";

export const ExtractedReportSchema = z.object({
  language: z.string().min(1),
  location: z.string().nullable(),
  peopleCount: z.number().int().nonnegative().nullable(),
  injuries: z.string().nullable(),
  resourcesNeeded: z.array(z.string()),
  urgency: z.enum(["Critical", "High", "Medium", "Low"]),
  confidence: z.number().min(0).max(1),
  reason: z.string().min(1),
});

interface GeminiApiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

const MISSING_KEY_REASON =
  "GEMINI_API_KEY is not configured in .env.local or Vercel Environment Variables.";

function isApiKeySet(apiKey: string | undefined): apiKey is string {
  return Boolean(apiKey && apiKey !== "your_gemini_api_key_here");
}

function buildGeminiRequestBody(
  model: string,
  systemText: string,
  userText: string,
  responseSchema: unknown
): string {
  const generationConfig: Record<string, unknown> = {
    temperature: 0.1,
    responseMimeType: "application/json",
    responseSchema,
  };

  if (model.startsWith("gemini-2.5")) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  return JSON.stringify({
    systemInstruction: { parts: [{ text: systemText }] },
    contents: [{ role: "user", parts: [{ text: userText }] }],
    generationConfig,
  });
}

function parseGeminiJsonPayload(rawText: string): unknown {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

async function callGeminiWithErrorDetail(
  endpoint: string,
  body: string,
  timeoutMs: number
): Promise<GeminiApiResponse> {
  const controller = new AbortController();
  const timerId = setTimeout(() => {
    controller.abort(new Error(`Request timed out after ${timeoutMs}ms`));
  }, timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const errBody = (await response.json()) as {
          error?: { message?: string };
        };
        if (errBody.error?.message) {
          detail = `HTTP ${response.status}: ${errBody.error.message}`;
        }
      } catch {
        // ignore non-JSON error body
      }
      throw new Error(detail);
    }

    return (await response.json()) as GeminiApiResponse;
  } finally {
    clearTimeout(timerId);
  }
}

interface CascadeParams<T> {
  apiKey: string;
  systemText: string;
  userText: string;
  responseSchema: unknown;
  timeoutMs: number;
  validate: (parsed: unknown) => T | null;
}

async function runGeminiCascade<T>(
  params: CascadeParams<T>
): Promise<{ data: T; model: string } | { error: string }> {
  let lastError = "All Gemini models failed.";

  for (const model of GEMINI_MODEL_CASCADE) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        params.apiKey
      )}`;
      const payload = await callGeminiWithErrorDetail(
        endpoint,
        buildGeminiRequestBody(
          model,
          params.systemText,
          params.userText,
          params.responseSchema
        ),
        params.timeoutMs
      );

      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastError = `${model} returned empty content.`;
        continue;
      }

      const validated = params.validate(parseGeminiJsonPayload(rawText));
      if (validated === null) {
        lastError = `${model} returned unexpected JSON schema.`;
        continue;
      }

      return { data: validated, model };
    } catch (err: unknown) {
      lastError = `${model}: ${getErrorMessage(err)}`;
      console.warn(`[Krisis] Gemini model ${model} failed:`, getErrorMessage(err));
    }
  }

  return { error: lastError };
}

/**
 * Extracts structured triage data using Gemini model cascade, falling back gracefully on failure.
 */
export async function extractWithGeminiCascade(
  sanitizedMaskedText: string,
  apiKey: string | undefined = process.env.GEMINI_API_KEY
): Promise<ExtractionResult> {
  if (!isApiKeySet(apiKey)) {
    return {
      ...extractDeterministic(sanitizedMaskedText),
      fallbackReason: MISSING_KEY_REASON,
    };
  }

  const outcome = await runGeminiCascade({
    apiKey,
    systemText: EXTRACTOR_SYSTEM_PROMPT,
    userText: buildExtractorPrompt(sanitizedMaskedText),
    responseSchema: GEMINI_EXTRACTION_RESPONSE_SCHEMA,
    timeoutMs: 10_000,
    validate: (parsed) => {
      const res = ExtractedReportSchema.safeParse(parsed);
      return res.success ? res.data : null;
    },
  });

  if ("error" in outcome) {
    return {
      ...extractDeterministic(sanitizedMaskedText),
      fallbackReason: outcome.error,
    };
  }

  return {
    extracted: outcome.data,
    source: "gemini",
    modelUsed: outcome.model,
    isPrankOrSuspicious: hasSuspiciousSignals(sanitizedMaskedText),
  };
}

/**
 * Extracts structured triage data for a batch of messages in a single Gemini call
 * with proper systemInstruction, falling back to deterministic extraction on failure.
 */
export async function extractBatchWithGeminiCascade(
  sanitizedMaskedMessages: string[],
  apiKey: string | undefined = process.env.GEMINI_API_KEY
): Promise<ExtractionResult[]> {
  if (sanitizedMaskedMessages.length === 0) return [];
  if (sanitizedMaskedMessages.length === 1) {
    return [await extractWithGeminiCascade(sanitizedMaskedMessages[0]!, apiKey)];
  }

  if (!isApiKeySet(apiKey)) {
    return sanitizedMaskedMessages.map((msg) => ({
      ...extractDeterministic(msg),
      fallbackReason: MISSING_KEY_REASON,
    }));
  }

  const outcome = await runGeminiCascade({
    apiKey,
    systemText: BULK_EXTRACTOR_SYSTEM_PROMPT,
    userText: buildBulkExtractorPrompt(sanitizedMaskedMessages),
    responseSchema: GEMINI_BULK_EXTRACTION_RESPONSE_SCHEMA,
    timeoutMs: 15_000,
    validate: (parsed) => {
      const res = z.array(ExtractedReportSchema).safeParse(parsed);
      if (!res.success || res.data.length !== sanitizedMaskedMessages.length) {
        return null;
      }
      return res.data;
    },
  });

  if ("error" in outcome) {
    return sanitizedMaskedMessages.map((msg) => ({
      ...extractDeterministic(msg),
      fallbackReason: outcome.error,
    }));
  }

  return outcome.data.map((extracted, idx) => ({
    extracted,
    source: "gemini",
    modelUsed: outcome.model,
    isPrankOrSuspicious: hasSuspiciousSignals(sanitizedMaskedMessages[idx]!),
  }));
}
