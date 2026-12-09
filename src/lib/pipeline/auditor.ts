import { CONFIDENCE_VERIFICATION_THRESHOLD } from "../constants";
import { KNOWN_LOCATIONS, resolveVerifiedCoordinates } from "../locations";
import { detectPromptInjection } from "../security";
import type { ExtractedReport, VerificationStatus } from "../types";

export interface AuditResult {
  auditedReport: ExtractedReport;
  verificationStatus: VerificationStatus;
  verificationReasons: string[];
  coordinates: { lat: number; lng: number } | null;
  hallucinationStripped: boolean;
}

function isLocationGroundedInText(location: string, sourceText: string): boolean {
  const lowerSource = sourceText.toLowerCase();
  const lowerLoc = location.toLowerCase();

  if (lowerSource.includes(lowerLoc)) {
    return true;
  }

  // Check known aliases if Gemini normalized to a canonical name
  const known = KNOWN_LOCATIONS.find(
    (entry) => entry.canonicalName.toLowerCase() === lowerLoc
  );
  if (known && known.aliases.some((alias) => lowerSource.includes(alias))) {
    return true;
  }

  // Check meaningful tokens (>= 4 chars) from location
  const tokens = lowerLoc
    .split(/[\s,.-]+/)
    .filter((token) => token.length >= 4);
  return tokens.some((token) => lowerSource.includes(token));
}

function isPeopleCountGroundedInText(sourceText: string): boolean {
  return /\d+/.test(sourceText) || /\b(one|two|three|four|five|six|seven|eight|nine|ten|family|couple)\b/i.test(sourceText);
}

/**
 * Auditor Agent: enforces zero-hallucination grounding and flags uncertain or suspicious reports for human review.
 */
export function auditExtractedReport(
  report: ExtractedReport,
  sourceText: string,
  isPrankOrSuspicious: boolean
): AuditResult {
  const verificationReasons: string[] = [];
  let hallucinationStripped = false;
  let groundedLocation = report.location;
  let groundedPeopleCount = report.peopleCount;

  if (groundedLocation !== null && !isLocationGroundedInText(groundedLocation, sourceText)) {
    groundedLocation = null;
    hallucinationStripped = true;
    verificationReasons.push("Unverified location removed (not explicitly in message)");
  }

  if (groundedPeopleCount !== null && !isPeopleCountGroundedInText(sourceText)) {
    groundedPeopleCount = null;
    hallucinationStripped = true;
    verificationReasons.push("Unverified people count removed (not explicitly in message)");
  }

  if (groundedLocation === null) {
    verificationReasons.push("Missing explicit location");
  }

  if (report.confidence < CONFIDENCE_VERIFICATION_THRESHOLD) {
    verificationReasons.push(
      `Low confidence (${Math.round(report.confidence * 100)}%)`
    );
  }

  if (detectPromptInjection(sourceText)) {
    verificationReasons.push("Prompt-injection attempt detected");
  }

  if (isPrankOrSuspicious) {
    verificationReasons.push("Suspicious or prank-like content");
  }

  const needsReview = verificationReasons.length > 0;
  const coordinates = needsReview
    ? null
    : resolveVerifiedCoordinates(groundedLocation);

  return {
    auditedReport: {
      ...report,
      location: groundedLocation,
      peopleCount: groundedPeopleCount,
    },
    verificationStatus: needsReview ? "needs_verification" : "auto_verified",
    verificationReasons,
    coordinates,
    hallucinationStripped,
  };
}
