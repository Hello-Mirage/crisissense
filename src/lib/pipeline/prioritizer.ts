import type { ExtractedReport, UrgencyLevel } from "../types";

export interface PrioritizedOutput {
  urgency: UrgencyLevel;
  reason: string;
}

/**
 * Prioritizer Agent: enforces safety-first urgency rules and concise operator explanations.
 */
export function prioritizeReport(
  extracted: ExtractedReport,
  isPrankOrSuspicious: boolean
): PrioritizedOutput {
  if (isPrankOrSuspicious) {
    return {
      urgency: "Low",
      reason: extracted.reason.includes("Flagged")
        ? extracted.reason
        : "Flagged as suspicious or prank; downgraded pending operator check.",
    };
  }

  if (
    extracted.injuries &&
    /unconscious|bleeding|severe/i.test(extracted.injuries) &&
    extracted.urgency !== "Critical"
  ) {
    return {
      urgency: "Critical",
      reason: `Upgraded to Critical due to severe medical condition: ${extracted.injuries}`,
    };
  }

  if (
    extracted.peopleCount !== null &&
    extracted.peopleCount >= 10 &&
    extracted.urgency === "Medium"
  ) {
    return {
      urgency: "High",
      reason: `Upgraded to High due to ${extracted.peopleCount} people affected.`,
    };
  }

  return {
    urgency: extracted.urgency,
    reason: extracted.reason,
  };
}
