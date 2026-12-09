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
    badgeClass: "Critical",
    accentColor: "#D32F2F",
  },
  High: {
    level: "High",
    rank: 1,
    badgeClass: "High",
    accentColor: "#EF7B00",
  },
  Medium: {
    level: "Medium",
    rank: 2,
    badgeClass: "Medium",
    accentColor: "#F2C200",
  },
  Low: {
    level: "Low",
    rank: 3,
    badgeClass: "Low",
    accentColor: "#1F7A48",
  },
};

export interface LocaleStrings {
  appTitle: string;
  disclaimer: string;
  intakeHeading: string;
  intakePlaceholder: string;
  bulkPlaceholder: string;
  rankedTab: string;
  verifyTab: string;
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
  srcHeading: string;
  fieldsHeading: string;
  pipeHeading: string;
  sugHeading: string;
  suggestionsNote: string;
  notStated: string;
  fromLabel: string;
  mergedHeading: string;
  emptyQueue: string;
  settingsLabel: string;
  intakeTab: string;
  rankedQueueTab: string;
  alertCoordinatorLabel: string;
}

export const LOCALE_STRINGS: Record<SupportedLocale, LocaleStrings> = {
  en: {
    appTitle: "Krisis",
    disclaimer:
      "Decision-support prototype. Not an emergency service. Nothing here is sent or dispatched.",
    intakeHeading: "Citizen message",
    intakePlaceholder:
      "Paste a citizen message: Hindi, Bengali (romanized) or English",
    bulkPlaceholder:
      "Paste multiple citizen reports (one per line, max 50)...",
    rankedTab: "Ranked",
    verifyTab: "Needs verification",
    mapHeading: "Verified map",
    submitLabel: "Analyze",
    bulkModeLabel: "Bulk",
    singleModeLabel: "Single",
    voiceLabel: "Voice",
    simulateNightLabel: "Simulate night",
    trustPanelLabel: "Trust panel",
    needsVerificationLabel: "Needs verification",
    confirmLabel: "Confirm",
    editLabel: "Edit",
    rejectLabel: "Reject",
    srcHeading: "Message as received",
    fieldsHeading: "What was pulled out",
    pipeHeading: "How it was decided",
    sugHeading: "Suggested response",
    suggestionsNote: "A person decides and dispatches. This app sends nothing.",
    notStated: "Not stated",
    fromLabel: "from",
    mergedHeading: "Merged reports",
    emptyQueue: "Nothing here yet. Paste a message in Intake, or run Simulate night.",
    settingsLabel: "Settings",
    intakeTab: "Add report",
    rankedQueueTab: "Ranked queue",
    alertCoordinatorLabel: "Alert coordinator",
  },
  hi: {
    appTitle: "Krisis",
    disclaimer:
      "निर्णय-सहायता प्रोटोटाइप। आपातकालीन सेवा नहीं। यहाँ से कुछ भेजा नहीं जाता।",
    intakeHeading: "नागरिक संदेश",
    intakePlaceholder:
      "हिंदी, बंगाली (रोमन), या अंग्रेज़ी में संदेश लिखें...",
    bulkPlaceholder: "कई संदेश पेस्ट करें (प्रति पंक्ति एक, अधिकतम 50)...",
    rankedTab: "क्रमबद्ध",
    verifyTab: "सत्यापन चाहिए",
    mapHeading: "सत्यापित नक्शा",
    submitLabel: "जाँचें",
    bulkModeLabel: "बल्क",
    singleModeLabel: "सिंगल",
    voiceLabel: "आवाज़",
    simulateNightLabel: "रात का सिमुलेशन",
    trustPanelLabel: "विश्वास पैनल",
    needsVerificationLabel: "सत्यापन चाहिए",
    confirmLabel: "पुष्टि",
    editLabel: "बदलें",
    rejectLabel: "अस्वीकार",
    srcHeading: "प्राप्त संदेश",
    fieldsHeading: "निकाली गई जानकारी",
    pipeHeading: "निर्णय कैसे हुआ",
    sugHeading: "सुझाया गया जवाब",
    suggestionsNote: "निर्णय और डिस्पैच इंसान करता है। यह ऐप कुछ नहीं भेजता।",
    notStated: "नहीं बताया",
    fromLabel: "स्रोत",
    mergedHeading: "मिलाई गई रिपोर्ट",
    emptyQueue: "अभी कोई रिपोर्ट नहीं है। इनपुट टैब में संदेश लिखें या सिमुलेशन चलाएं।",
    settingsLabel: "सेटिंग्स",
    intakeTab: "संदेश जोड़ें",
    rankedQueueTab: "प्राथमिकता सूची",
    alertCoordinatorLabel: "समन्वयक को अलर्ट",
  },
  bn: {
    appTitle: "Krisis",
    disclaimer:
      "সিদ্ধান্ত-সহায়ক প্রোটোটাইপ। জরুরি পরিষেবা নয়। এখান থেকে কিছু পাঠানো হয় না।",
    intakeHeading: "নাগরিক বার্তা",
    intakePlaceholder:
      "হিন্দি, বাংলা (রোমানাইজড), বা ইংরেজিতে বার্তা লিখুন...",
    bulkPlaceholder: "একাধিক বার্তা দিন (প্রতি লাইনে একটি, সর্বোচ্চ ৫০)...",
    rankedTab: "র‍্যাঙ্ক",
    verifyTab: "যাচাই দরকার",
    mapHeading: "যাচাইকৃত মানচিত্র",
    submitLabel: "বিশ্লেষণ",
    bulkModeLabel: "বাল্ক",
    singleModeLabel: "সিঙ্গল",
    voiceLabel: "ভয়েস",
    simulateNightLabel: "রাতের সিমুলেশন",
    trustPanelLabel: "বিশ্বাস প্যানেল",
    needsVerificationLabel: "যাচাই দরকার",
    confirmLabel: "নিশ্চিত",
    editLabel: "সম্পাদনা",
    rejectLabel: "বাতিল",
    srcHeading: "প্রাপ্ত বার্তা",
    fieldsHeading: "যা বের করা হয়েছে",
    pipeHeading: "সিদ্ধান্ত কীভাবে হলো",
    sugHeading: "প্রস্তাবিত পদক্ষেপ",
    suggestionsNote: "মানুষ সিদ্ধান্ত নিয়ে পাঠাবে। এই অ্যাপ কিছু পাঠায় না।",
    notStated: "বলা নেই",
    fromLabel: "উৎস",
    mergedHeading: "একত্র রিপোর্ট",
    emptyQueue: "এখনও কিছু নেই। ইনপুট ট্যাবে বার্তা দিন বা সিমুলেশন চালান।",
    settingsLabel: "সেটিংস",
    intakeTab: "বার্তা যোগ করুন",
    rankedQueueTab: "অগ্রাধিকার তালিকা",
    alertCoordinatorLabel: "সমন্বয়ককে সতর্কতা",
  },
};
