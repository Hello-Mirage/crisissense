export type UrgencyLevel = "Critical" | "High" | "Medium" | "Low";

export type SupportedLocale = "en" | "hi" | "bn";

export type VerificationStatus =
  | "auto_verified"
  | "needs_verification"
  | "confirmed"
  | "edited"
  | "rejected";

export type TriageSource = "gemini" | "fallback";

export interface ExtractedReport {
  language: string;
  location: string | null;
  peopleCount: number | null;
  injuries: string | null;
  resourcesNeeded: string[];
  urgency: UrgencyLevel;
  confidence: number;
  reason: string;
}

export interface IncidentCard extends ExtractedReport {
  id: string;
  maskedMessage: string;
  source: TriageSource;
  modelUsed: string | null;
  verificationStatus: VerificationStatus;
  verificationReasons: string[];
  suggestedTeams: string[];
  duplicateCount: number;
  mergedReportIds: string[];
  coordinates: { lat: number; lng: number } | null;
  createdAtIso: string;
}
