export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

/**
 * Splits message text into plain and highlighted segments for matching evidence phrases.
 * Pure and XSS-safe (rendered via React text nodes, never innerHTML).
 */
export function splitEvidenceHighlights(
  text: string,
  evidenceTerms: Array<string | null | undefined>
): HighlightSegment[] {
  const lower = text.toLowerCase();
  const ranges: Array<[number, number]> = [];

  for (const rawTerm of evidenceTerms) {
    if (!rawTerm) continue;
    const term = rawTerm.trim();
    if (!term) continue;
    const idx = lower.indexOf(term.toLowerCase());
    if (idx >= 0) {
      ranges.push([idx, idx + term.length]);
    }
  }

  if (ranges.length === 0) {
    return [{ text, highlighted: false }];
  }

  ranges.sort((a, b) => a[0] - b[0]);

  const segments: HighlightSegment[] = [];
  let cursor = 0;

  for (const [start, end] of ranges) {
    if (start < cursor) continue;
    if (start > cursor) {
      segments.push({ text: text.slice(cursor, start), highlighted: false });
    }
    segments.push({ text: text.slice(start, end), highlighted: true });
    cursor = end;
  }

  if (cursor < text.length) {
    segments.push({ text: text.slice(cursor), highlighted: false });
  }

  return segments;
}
