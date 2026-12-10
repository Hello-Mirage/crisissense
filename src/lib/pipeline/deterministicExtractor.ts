import { findExplicitLocationInText } from "../locations";
import { detectPromptInjection } from "../security";
import type { ExtractedReport, TriageSource, UrgencyLevel } from "../types";

export interface ExtractionResult {
  extracted: ExtractedReport;
  source: TriageSource;
  modelUsed: string | null;
  isPrankOrSuspicious: boolean;
  fallbackReason?: string;
}

export const PRANK_PATTERNS = [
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
  if (/[\u0900-\u097F]/.test(text)) return "Hindi";
  if (/[\u0980-\u09FF]/.test(text)) return "Bengali";
  const hasHinglish =
    /\b(paani|pani|bachao|log|ghar|chhat|bhai|hai|mein|se)\b/i.test(text);
  const hasBenglish =
    /\b(jol|bachan|dada|bari|lok|amader|geche|khub|korun)\b/i.test(text);

  if (hasHinglish && hasBenglish) return "Hindi/Bengali/English Mixed";
  if (hasHinglish) return "Hindi (Romanized) / English";
  if (hasBenglish) return "Bengali (Romanized) / English";
  return "English";
}

function extractPeopleCountDeterministic(text: string): number | null {
  const match = text.match(
    /\b(\d{1,4})\s*(?:people|persons|log|lok|jana|family|members|kids|children|bacche)\b/i
  );
  if (!match?.[1]) return null;
  const count = Number.parseInt(match[1], 10);
  return Number.isFinite(count) && count > 0 ? count : null;
}

function extractResourcesDeterministic(lower: string): string[] {
  const resources: string[] = [];
  if (/\b(boat|nouka|naav|flood|paani|jol|drowning|doob)\b/.test(lower)) {
    resources.push("Rescue Boat");
  }
  if (
    /\b(injured|ghayal|ahoto|bleeding|medical|ambulance|doctor|oshudh|dawai)\b/.test(
      lower
    )
  ) {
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
 * Checks whether raw text exhibits prank or prompt-injection signals.
 */
export function hasSuspiciousSignals(text: string): boolean {
  return (
    PRANK_PATTERNS.some((pattern) => pattern.test(text)) ||
    detectPromptInjection(text)
  );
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
