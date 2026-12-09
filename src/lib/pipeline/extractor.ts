import { z } from "zod";
import { GEMINI_MODEL_CASCADE } from "../constants";
import { getErrorMessage } from "../http";
import { findExplicitLocationInText } from "../locations";
import {
  buildBulkExtractorPrompt,
  buildExtractorPrompt,
  BULK_EXTRACTOR_SYSTEM_PROMPT,
  EXTRACTOR_SYSTEM_PROMPT,
  GEMINI_BULK_EXTRACTION_RESPONSE_SCHEMA,
  GEMINI_EXTRACTION_RESPONSE_SCHEMA,
} from "../prompts/v1/triagePrompts";
import { detectPromptInjection } from "../security";
import type { ExtractedReport, TriageSource, UrgencyLevel } from "../types";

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

export interface ExtractionResult {
  extracted: ExtractedReport;
  source: TriageSource;
  modelUsed: string | null;
  isPrankOrSuspicious: boolean;
  fallbackReason?: string;
}

const PRANK_PATTERNS = [
  /\b(alien|ufo|zombie|prank|jk|just kidding|lol|haha|test123|pizza)\b/i,
];

const CRITICAL_KEYWORDS = [
  "trapped",
  "drowning",
  "doob",
  "phase",
  "fasa",
  "atke",
  "collapse",
  "unconscious",
  "bleeding",
  "sos",
  "🆘",
  "bachao",
  "bachan",
  "bhashche",
  "child",
  "baby",
  "pregnant",
  "2nd floor",
  "roof",
  "chhat",
  "chad",
];

const HIGH_KEYWORDS = [
  "flood",
  "paani",
  "pani",
  "jol",
  "water",
  "injured",
  "ghayal",
  "ahoto",
  "hospital",
  "boat",
  "nouka",
  "ambulance",
  "cyclone",
  "jhor",
  "toofan",
];

const MEDIUM_KEYWORDS = [
  "food",
  "khabar",
  "khana",
  "ration",
  "medicine",
  "oshudh",
  "dawai",
  "power",
  "electricity",
  "bijli",
  "current",
  "shelter",
];

function detectLanguageDeterministic(text: string): string {
  const hasDevanagari = /[\u0900-\u097F]/.test(text);
  const hasBengali = /[\u0980-\u09FF]/.test(text);
  const hasHinglish = /\b(paani|pani|bachao|log|ghar|chhat|bhai|hai|mein|se)\b/i.test(
    text
  );
  const hasBenglish = /\b(jol|bachan|dada|bari|lok|amader|geche|khub|korun)\b/i.test(
    text
  );

  if (hasDevanagari) return "Hindi";
  if (hasBengali) return "Bengali";
  if (hasHinglish && hasBenglish) return "Hindi/Bengali/English Mixed";
  if (hasHinglish) return "Hindi (Romanized) / English";
  if (hasBenglish) return "Bengali (Romanized) / English";
  return "English";
}

function extractPeopleCountDeterministic(text: string): number | null {
  const match = text.match(
    /\b(\d{1,4})\s*(?:people|persons|log|lok|jana|family|members|kids|children|bacche)\b/i
  );
  if (match && match[1]) {
    const count = Number.parseInt(match[1], 10);
    if (Number.isFinite(count) && count > 0) {
      return count;
    }
  }
  return null;
}

function extractResourcesDeterministic(lower: string): string[] {
  const resources: string[] = [];
  if (/\b(boat|nouka|naav|flood|paani|jol|drowning|doob)\b/.test(lower)) {
    resources.push("Rescue Boat");
  }
  if (/\b(injured|ghayal|ahoto|bleeding|medical|ambulance|doctor|oshudh|dawai)\b/.test(lower)) {
    resources.push("Medical / Ambulance");
  }
  if (/\b(water|drinking|pyaas|food|khabar|khana|ration)\b/.test(lower)) {
    resources.push("Food & Drinking Water");
  }
  if (/\b(power|bijli|current|electricity|light)\b/.test(lower)) {
    resources.push("Power / Generator");
  }
  return resources;
}

/**
 * Deterministic multilingual fallback extractor when Gemini API is unavailable or fails.
 */
export function extractDeterministic(text: string): ExtractionResult {
  const lower = text.toLowerCase();
  const isPrank = PRANK_PATTERNS.some((pattern) => pattern.test(lower));
  const isInjection = detectPromptInjection(text);
  const location = findExplicitLocationInText(text);
  const peopleCount = extractPeopleCountDeterministic(text);
  const resourcesNeeded = extractResourcesDeterministic(lower);
  const language = detectLanguageDeterministic(text);

  let injuries: string | null = null;
  if (/\b(bleeding|unconscious|fracture|critical|behosh)\b/i.test(lower)) {
    injuries = "Severe injury / unconsciousness reported";
  } else if (/\b(injured|ghayal|ahoto|sick|ill)\b/i.test(lower)) {
    injuries = "Injuries or medical distress reported";
  }

  let urgency: UrgencyLevel = "Low";
  let confidence = 0.72;
  let reason = "Fallback triage: routine or non-urgent report.";

  if (isPrank || isInjection) {
    urgency = "Low";
    confidence = 0.25;
    reason = isInjection
      ? "Flagged: suspicious prompt-injection phrasing detected."
      : "Flagged: likely prank or non-emergency message.";
  } else if (CRITICAL_KEYWORDS.some((kw) => lower.includes(kw))) {
    urgency = "Critical";
    confidence = location ? 0.84 : 0.55;
    reason =
      "Immediate life-safety indicators detected (trapped/rising water/SOS).";
  } else if (HIGH_KEYWORDS.some((kw) => lower.includes(kw))) {
    urgency = "High";
    confidence = location ? 0.78 : 0.52;
    reason =
      "Active flood/cyclone impact or medical need requiring rapid response.";
  } else if (MEDIUM_KEYWORDS.some((kw) => lower.includes(kw))) {
    urgency = "Medium";
    confidence = location ? 0.74 : 0.5;
    reason = "Essential supply or utility disruption reported.";
  } else {
    confidence = 0.42;
    reason = "Unclear message content; requires human operator review.";
  }

  return {
    extracted: {
      language,
      location,
      peopleCount,
      injuries,
      resourcesNeeded,
      urgency,
      confidence,
      reason,
    },
    source: "fallback",
    modelUsed: null,
    isPrankOrSuspicious: isPrank || isInjection,
  };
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
    systemInstruction: {
      parts: [{ text: systemText }],
    },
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

/**
 * Extracts structured triage data using Gemini model cascade, falling back gracefully on failure.
 */
export async function extractWithGeminiCascade(
  sanitizedMaskedText: string,
  apiKey: string | undefined = process.env.GEMINI_API_KEY
): Promise<ExtractionResult> {
  const isPrank = PRANK_PATTERNS.some((p) => p.test(sanitizedMaskedText));
  const isInjection = detectPromptInjection(sanitizedMaskedText);

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return {
      ...extractDeterministic(sanitizedMaskedText),
      fallbackReason:
        "GEMINI_API_KEY is not configured in .env.local or Vercel Environment Variables.",
    };
  }

  const prompt = buildExtractorPrompt(sanitizedMaskedText);
  let lastError = "All Gemini models failed.";

  for (const model of GEMINI_MODEL_CASCADE) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      const payload = await callGeminiWithErrorDetail(
        endpoint,
        buildGeminiRequestBody(
          model,
          EXTRACTOR_SYSTEM_PROMPT,
          prompt,
          GEMINI_EXTRACTION_RESPONSE_SCHEMA
        ),
        10_000
      );

      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastError = `${model} returned empty content.`;
        continue;
      }

      const parsedJson = parseGeminiJsonPayload(rawText);
      const validated = ExtractedReportSchema.safeParse(parsedJson);
      if (!validated.success) {
        lastError = `${model} returned unexpected JSON schema.`;
        continue;
      }

      return {
        extracted: validated.data,
        source: "gemini",
        modelUsed: model,
        isPrankOrSuspicious: isPrank || isInjection,
      };
    } catch (err: unknown) {
      lastError = `${model}: ${getErrorMessage(err)}`;
      console.warn(`[Krisis] Gemini model ${model} failed:`, getErrorMessage(err));
    }
  }

  return {
    ...extractDeterministic(sanitizedMaskedText),
    fallbackReason: lastError,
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
  if (sanitizedMaskedMessages.length === 0) {
    return [];
  }

  if (sanitizedMaskedMessages.length === 1) {
    const single = await extractWithGeminiCascade(
      sanitizedMaskedMessages[0]!,
      apiKey
    );
    return [single];
  }

  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return sanitizedMaskedMessages.map((msg) => ({
      ...extractDeterministic(msg),
      fallbackReason:
        "GEMINI_API_KEY is not configured in .env.local or Vercel Environment Variables.",
    }));
  }

  const prompt = buildBulkExtractorPrompt(sanitizedMaskedMessages);
  let lastError = "All Gemini bulk models failed.";

  for (const model of GEMINI_MODEL_CASCADE) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      const payload = await callGeminiWithErrorDetail(
        endpoint,
        buildGeminiRequestBody(
          model,
          BULK_EXTRACTOR_SYSTEM_PROMPT,
          prompt,
          GEMINI_BULK_EXTRACTION_RESPONSE_SCHEMA
        ),
        15_000
      );

      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        lastError = `${model} returned empty bulk content.`;
        continue;
      }

      const parsedJson = parseGeminiJsonPayload(rawText);
      const validated = z.array(ExtractedReportSchema).safeParse(parsedJson);
      if (
        !validated.success ||
        validated.data.length !== sanitizedMaskedMessages.length
      ) {
        lastError = `${model} bulk output length or schema mismatch.`;
        continue;
      }

      return validated.data.map((extracted, idx) => {
        const msg = sanitizedMaskedMessages[idx]!;
        const isPrank = PRANK_PATTERNS.some((p) => p.test(msg));
        const isInjection = detectPromptInjection(msg);
        return {
          extracted,
          source: "gemini",
          modelUsed: model,
          isPrankOrSuspicious: isPrank || isInjection,
        };
      });
    } catch (err: unknown) {
      lastError = `${model}: ${getErrorMessage(err)}`;
      console.warn(`[Krisis] Gemini bulk model ${model} failed:`, getErrorMessage(err));
    }
  }

  return sanitizedMaskedMessages.map((msg) => ({
    ...extractDeterministic(msg),
    fallbackReason: lastError,
  }));
}
