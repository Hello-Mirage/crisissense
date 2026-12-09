import { afterEach, describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/health", () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it("returns 200 with app status and key configuration flag", async () => {
    delete process.env.GEMINI_API_KEY;
    const res = await GET();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      status: string;
      app: string;
      geminiConfigured: boolean;
    };
    expect(body).toEqual({
      status: "ok",
      app: "Krisis",
      geminiConfigured: false,
    });
  });
});
