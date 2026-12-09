import { MAX_MESSAGE_LENGTH } from "../constants";
import { maskPii, sanitizeUntrustedText } from "../security";
import type { IncidentCard } from "../types";
import { auditExtractedReport } from "./auditor";
import { mergeIncidentIntoQueue } from "./deduper";
import { extractWithGeminiCascade } from "./extractor";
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
    coordinates: audit.coordinates,
    createdAtIso: options.nowIso ?? new Date().toISOString(),
  };
}

/**
 * Runs the pipeline across a batch of messages and applies the Deduper agent across the resulting queue.
 */
export async function runTriageBatch(
  messages: string[],
  existingQueue: IncidentCard[] = [],
  options: TriagePipelineOptions = {}
): Promise<{ queue: IncidentCard[]; processedCount: number; mergedCount: number }> {
  const cards = await Promise.all(
    messages.map((msg) => runTriageForMessage(msg, options))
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
  };
}
