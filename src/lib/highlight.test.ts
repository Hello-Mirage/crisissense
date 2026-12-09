import { describe, expect, it } from "vitest";
import { splitEvidenceHighlights } from "./highlight";

describe("splitEvidenceHighlights", () => {
  it("splits text into plain and highlighted segments without HTML injection", () => {
    const segments = splitEvidenceHighlights(
      "Bhai Salt Lake mein paani hai, 4 log phase",
      ["Salt Lake", "4 log", null, "missing"]
    );

    expect(segments.some((s) => s.highlighted && s.text === "Salt Lake")).toBe(
      true
    );
    expect(segments.some((s) => s.highlighted && s.text === "4 log")).toBe(
      true
    );
    expect(segments.map((s) => s.text).join("")).toBe(
      "Bhai Salt Lake mein paani hai, 4 log phase"
    );
  });

  it("returns single unhighlighted segment when no evidence matches", () => {
    const segments = splitEvidenceHighlights("Help please", [null, ""]);
    expect(segments).toEqual([{ text: "Help please", highlighted: false }]);
  });
});
