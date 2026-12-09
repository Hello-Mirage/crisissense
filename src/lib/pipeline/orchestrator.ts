import { MAX_MESSAGE_LENGTH } from "../constants";
import { maskPii, sanitizeUntrustedText } from "../security";
import type { EvidenceSpans, IncidentCard } from "../types";
import { auditExtractedReport } from "./auditor";
import { mergeIncidentIntoQueue } from "./deduper";
import {
  extractBatchWithGeminiCascade,
  extractWithGeminiCascade,
  type ExtractionResult,
} from "./extractor";
import { planSuggestedTeams } from "./planner";
import { prioritizeReport } from "./prioritizer";

export interface TriagePipelineOptions {
  apiKey?: string;
  nowIso?: string;
  idFactory?: () => string;
}

function defaultIdFactory(): string {
  return `inc_${Math.random().toString(36).slice(2, 10)}`;
}

function findMatchingPhrase(
  sourceText: string,
  candidates: Array<string | null | undefined>
): string | null {
  const lower = sourceText.toLowerCase();
  for (const candidate of candidates) {
    if (!candidate) continue;
    const idx = lower.indexOf(candidate.toLowerCase());
    if (idx >= 0) {
      return sourceText.slice(idx, idx + candidate.length);
    }
  }
  return null;
}

function deriveEvidenceSpans(
  maskedMessage: string,
  location: string | null,
  peopleCount: number | null,
  injuries: string | null,
  resourcesNeeded: string[]
): EvidenceSpans {
  const locationSpan = location
    ? findMatchingPhrase(maskedMessage, [
        location,
        ...location.split(/[,\s]+/).filter((t) => t.length >= 4),
      ])
    : null;

  const peopleMatch =
    peopleCount !== null
      ? maskedMessage.match(
          /\b\d{1,4}\s*(?:people|persons|log|lok|jana|family|members|kids|children|bacche)?\b/i
        )?.[0] ?? null
      : null;

  const injurySpan = injuries
    ? findMatchingPhrase(maskedMessage, [
        "bleeding",
        "unconscious",
        "injured",
        "ghayal",
        "ahoto",
        "zakhmi",
        "sick",
        "oshustho",
      ])
    : null;

  const resourceSpan =
    resourcesNeeded.length > 0
      ? findMatchingPhrase(maskedMessage, [
          "boat",
          "nouka",
          "ambulance",
          "paani",
          "pani",
          "jol",
          "water",
          "food",
          "khabar",
          "khana",
          "bijli",
          "power",
          "trapped",
          "phase",
          "atke",
        ])
      : null;

  return {
    location: locationSpan,
    people: peopleMatch,
    injuries: injurySpan,
    resources: resourceSpan,
  };
}

export function finalizeIncidentCard(
  sanitized: string,
  maskedMessage: string,
  extraction: ExtractionResult,
  options: TriagePipelineOptions
): IncidentCard {
  // 2. Prioritizer
  const prioritized = prioritizeReport(
    extraction.extracted,
    extraction.isPrankOrSuspicious
  );

  const reportWithPriority = {
    ...extraction.extracted,
    urgency: prioritized.urgency,
    reason: prioritized.reason,
  };

  // 3. Planner (suggestions only)
  const suggestedTeams = planSuggestedTeams(
    reportWithPriority,
    prioritized.urgency,
    extraction.isPrankOrSuspicious
  );

  // 4. Auditor (zero hallucination & verification gate)
  const audit = auditExtractedReport(
    reportWithPriority,
    sanitized,
    extraction.isPrankOrSuspicious
  );

  const createId = options.idFactory ?? defaultIdFactory;

  return {
    id: createId(),
    ...audit.auditedReport,
    maskedMessage,
    source: extraction.source,
    modelUsed: extraction.modelUsed,
    verificationStatus: audit.verificationStatus,
    verificationReasons: audit.verificationReasons,
    suggestedTeams,
    duplicateCount: 1,
    mergedReportIds: [],
    mergedMessages: [],
    evidence: deriveEvidenceSpans(
      maskedMessage,
      audit.auditedReport.location,
      audit.auditedReport.peopleCount,
      audit.auditedReport.injuries,
      audit.auditedReport.resourcesNeeded
    ),
    coordinates: audit.coordinates,
    createdAtIso: options.nowIso ?? new Date().toISOString(),
  };
}

/**
 * Executes the full 5-agent pipeline (Extractor -> Prioritizer -> Planner -> Auditor) for a single message.
 */
export async function runTriageForMessage(
  rawMessage: string,
  options: TriagePipelineOptions = {}
): Promise<IncidentCard> {
  const sanitized = sanitizeUntrustedText(rawMessage, MAX_MESSAGE_LENGTH);
  const maskedMessage = maskPii(sanitized);

  // 1. Extractor
  const extraction = await extractWithGeminiCascade(
    maskedMessage,
    options.apiKey
  );

  return finalizeIncidentCard(sanitized, maskedMessage, extraction, options);
}

/**
 * Runs the pipeline across a batch of messages in a single bulk Gemini call and applies the Deduper agent.
 */
export async function runTriageBatch(
  messages: string[],
  existingQueue: IncidentCard[] = [],
  options: TriagePipelineOptions = {}
): Promise<{
  queue: IncidentCard[];
  processedCount: number;
  mergedCount: number;
  fallbackReason?: string;
}> {
  const prepared = messages.map((raw) => {
    const sanitized = sanitizeUntrustedText(raw, MAX_MESSAGE_LENGTH);
    return {
      sanitized,
      maskedMessage: maskPii(sanitized),
    };
  });

  const extractions = await extractBatchWithGeminiCascade(
    prepared.map((p) => p.maskedMessage),
    options.apiKey
  );

  const fallbackReason = extractions.find((e) => e.fallbackReason)?.fallbackReason;

  const cards = extractions.map((extraction, idx) =>
    finalizeIncidentCard(
      prepared[idx]!.sanitized,
      prepared[idx]!.maskedMessage,
      extraction,
      options
    )
  );

  let queue = [...existingQueue];
  let mergedCount = 0;

  for (const card of cards) {
    const result = mergeIncidentIntoQueue(queue, card);
    queue = result.queue;
    if (result.mergedIntoId !== null) {
      mergedCount += 1;
    }
  }

  return {
    queue,
    processedCount: cards.length,
    mergedCount,
    fallbackReason,
  };
}
