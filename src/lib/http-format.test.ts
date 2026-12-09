import { afterEach, describe, expect, it, vi } from "vitest";
import { formatUtcTime } from "./format";
import { fetchJsonWithTimeout, getErrorMessage } from "./http";

describe("format and http helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("formats ISO timestamps in UTC deterministically", () => {
    expect(formatUtcTime("2026-12-10T05:07:00Z")).toBe("05:07 UTC");
    expect(formatUtcTime("not-a-date")).toBe("--:-- UTC");
  });

  it("extracts messages from unknown errors", () => {
    expect(getErrorMessage(new Error("boom"))).toBe("boom");
    expect(getErrorMessage("string error")).toBe("string error");
    expect(getErrorMessage({ code: 500 })).toBe("An unexpected error occurred");
  });

  it("fetches JSON and throws on non-OK HTTP responses", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true }),
      })
    );

    const data = await fetchJsonWithTimeout<{ ok: boolean }>("/api/health");
    expect(data.ok).toBe(true);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: false,
        status: 503,
      })
    );

    await expect(fetchJsonWithTimeout("/api/health")).rejects.toThrow(
      "HTTP 503 from /api/health"
    );
  });
});
