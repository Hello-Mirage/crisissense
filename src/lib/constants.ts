import type { SupportedLocale, UrgencyLevel } from "./types";

export const APP_NAME = "Krisis";

export const CONFIDENCE_VERIFICATION_THRESHOLD = 0.65;

export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_BULK_MESSAGES = 50;

export const GEMINI_MODEL_CASCADE = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
] as const;

export interface UrgencyConfig {
  level: UrgencyLevel;
  rank: number;
  badgeClass: string;
  accentColor: string;
}

export const URGENCY_CONFIG: Record<UrgencyLevel, UrgencyConfig> = {
  Critical: {
    level: "Critical",
    rank: 0,
    badgeClass: "badge-critical",
    accentColor: "#dc2626",
  },
  High: {
    level: "High",
    rank: 1,
    badgeClass: "badge-high",
    accentColor: "#ea580c",
  },
  Medium: {
    level: "Medium",
    rank: 2,
    badgeClass: "badge-medium",
    accentColor: "#ca8a04",
  },
  Low: {
    level: "Low",
    rank: 3,
    badgeClass: "badge-low",
    accentColor: "#0284c7",
  },
};

export interface LocaleStrings {
  appTitle: string;
  subtitle: string;
  disclaimer: string;
  intakeHeading: string;
  intakePlaceholder: string;
  bulkPlaceholder: string;
  queueHeading: string;
  mapHeading: string;
  submitLabel: string;
  bulkModeLabel: string;
  singleModeLabel: string;
  voiceLabel: string;
  simulateNightLabel: string;
  trustPanelLabel: string;
  needsVerificationLabel: string;
  confirmLabel: string;
  editLabel: string;
  rejectLabel: string;
  suggestionsNote: string;
  unknownLocation: string;
  emptyQueue: string;
}

export const LOCALE_STRINGS: Record<SupportedLocale, LocaleStrings> = {
  en: {
    appTitle: "Krisis — AI Emergency Triage Command Center",
    subtitle: "Ranked, explainable, human-verified disaster triage",
    disclaimer:
      "Decision-support prototype only — not a replacement for official emergency services.",
    intakeHeading: "Citizen Report Intake",
    intakePlaceholder:
      "Paste a citizen message in Hindi, Bengali (Romanized), or English...",
    bulkPlaceholder:
      "Paste multiple citizen reports (one per line, max 50)...",
    queueHeading: "Priority Action Queue",
    mapHeading: "Verified Incident Map",
    submitLabel: "Analyze Report",
    bulkModeLabel: "Bulk Mode",
    singleModeLabel: "Single Mode",
    voiceLabel: "Voice Input",
    simulateNightLabel: "Simulate Night",
    trustPanelLabel: "Trust & Eval",
    needsVerificationLabel: "Needs Human Verification",
    confirmLabel: "Confirm",
    editLabel: "Edit",
    rejectLabel: "Reject",
    suggestionsNote: "AI Suggestions Only — Operator Confirmation Required",
    unknownLocation: "Unknown (Not Stated)",
    emptyQueue: "No incident reports yet. Submit a report or run Simulate Night.",
  },
  hi: {
    appTitle: "Krisis — एआई आपातकालीन ट्राइएज कमांड सेंटर",
    subtitle: "क्रमबद्ध, स्पष्ट और मानव-सत्यापित आपदा सहायता कतार",
    disclaimer:
      "केवल निर्णय-सहायता प्रोटोटाइप — वास्तविक आपातकालीन सेवा का विकल्प नहीं।",
    intakeHeading: "नागरिक रिपोर्ट इनपुट",
    intakePlaceholder:
      "हिंदी, बंगाली (रोमन), या अंग्रेज़ी में संदेश दर्ज करें...",
    bulkPlaceholder: "कई संदेश पेस्ट करें (प्रति पंक्ति एक, अधिकतम 50)...",
    queueHeading: "प्राथमिकता कार्य सूची",
    mapHeading: "सत्यापित घटना मानचित्र",
    submitLabel: "रिपोर्ट जांचें",
    bulkModeLabel: "बल्क मोड",
    singleModeLabel: "सिंगल मोड",
    voiceLabel: "वॉइस इनपुट",
    simulateNightLabel: "नाइट सिमुलेशन",
    trustPanelLabel: "विश्वसनीयता और मूल्यांकन",
    needsVerificationLabel: "मानव सत्यापन आवश्यक",
    confirmLabel: "पुष्टि करें",
    editLabel: "संपादित करें",
    rejectLabel: "अस्वीकार करें",
    suggestionsNote: "केवल एआई सुझाव — ऑपरेटर की पुष्टि आवश्यक",
    unknownLocation: "अज्ञात (संदेश में नहीं)",
    emptyQueue: "अभी कोई रिपोर्ट नहीं है। रिपोर्ट दर्ज करें या नाइट सिमुलेशन चलाएं।",
  },
  bn: {
    appTitle: "Krisis — এআই জরুরি ট্রায়াজ কমান্ড সেন্টার",
    subtitle: "অগ্রাধিকারভিত্তিক, ব্যাখ্যাযোগ্য ও মানব-যাচাইকৃত দুর্যোগ সহায়তা",
    disclaimer:
      "শুধুমাত্র সিদ্ধান্ত-সহায়তা প্রোটোটাইপ — প্রকৃত জরুরি পরিষেবার বিকল্প নয়।",
    intakeHeading: "নাগরিক বার্তা ইনপুট",
    intakePlaceholder:
      "হিন্দি, বাংলা (রোমানাইজড), বা ইংরেজিতে বার্তা লিখুন...",
    bulkPlaceholder: "একাধিক বার্তা দিন (প্রতি লাইনে একটি, সর্বোচ্চ ৫০)...",
    queueHeading: "অগ্রাধিকার অ্যাকশন কিউ",
    mapHeading: "যাচাইকৃত ঘটনার মানচিত্র",
    submitLabel: "বার্তা বিশ্লেষণ করুন",
    bulkModeLabel: "বাল্ক মোড",
    singleModeLabel: "সিঙ্গল মোড",
    voiceLabel: "ভয়েস ইনপুট",
    simulateNightLabel: "নাইট সিমুলেশন",
    trustPanelLabel: "ট্রাস্ট ও মূল্যায়ন",
    needsVerificationLabel: "মানব যাচাই প্রয়োজন",
    confirmLabel: "নিশ্চিত করুন",
    editLabel: "সম্পাদনা",
    rejectLabel: "বাতিল",
    suggestionsNote: "শুধুমাত্র এআই পরামর্শ — অপারেটর নিশ্চিতকরণ আবশ্যক",
    unknownLocation: "অজানা (উল্লেখ নেই)",
    emptyQueue: "এখনও কোনো বার্তা নেই। একটি বার্তা দিন বা নাইট সিমুলেশন চালান।",
  },
};
