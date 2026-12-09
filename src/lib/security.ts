const HTML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(?:all\s+)?(?:your|previous|prior|above|system|these|the)\s+instructions?/i,
  /disregard\s+(?:all\s+)?(?:your|previous|prior|above)\s+instructions?/i,
  /system\s+prompt/i,
  /override\s+(?:priority|urgency|rules)/i,
  /mark\s+(?:this|me|it)\s+(?:as\s+)?(?:critical|high|urgent)/i,
  /you\s+are\s+now\s+/i,
];

/**
 * Escapes HTML special characters to prevent XSS in dynamic HTML templates (e.g. Leaflet popups).
 */
export function escapeHtml(input: string): string {
  return input.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

/**
 * Masks sensitive PII such as phone numbers, email addresses, and 12-digit ID numbers.
 */
export function maskPii(text: string): string {
  return (
    text
      // Email addresses
      .replace(
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
        "[EMAIL_REDACTED]"
      )
      // 12-digit national IDs (e.g. Aadhaar-like patterns)
      .replace(/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, "[ID_REDACTED]")
      // Phone numbers (+91 / 10-digit mobile / formatted)
      .replace(
        /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}\b/g,
        (match) => {
          const digits = match.replace(/\D/g, "");
          if (digits.length >= 10 && digits.length <= 13) {
            return `[PHONE_***${digits.slice(-2)}]`;
          }
          return match;
        }
      )
  );
}

/**
 * Checks whether an untrusted citizen message contains common prompt-injection phrases.
 */
export function detectPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Normalizes and bounds untrusted text input to a safe maximum length.
 */
export function sanitizeUntrustedText(
  text: string,
  maxLength: number = 2000
): string {
  return text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maxLength);
}
