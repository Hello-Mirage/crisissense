import { afterEach, describe, expect, it } from "vitest";
import { POST } from "./route";

describe("POST /api/triage", () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it("returns 400 on malformed JSON or invalid payload", async () => {
    const badJson = new Request("http://localhost/api/triage", {
      method: "POST",
      body: "{bad-json",
    });
    const res1 = await POST(badJson);
    expect(res1.status).toBe(400);

    const emptyArr = new Request("http://localhost/api/triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: [] }),
    });
    const res2 = await POST(emptyArr);
    expect(res2.status).toBe(400);
  });

  it("triages valid messages and sets X-Fallback-Data when using fallback engine", async () => {
    delete process.env.GEMINI_API_KEY;
    const req = new Request("http://localhost/api/triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: ["SOS Salt Lake Sector V flood water 2nd floor 4 people trapped"],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("X-Fallback-Data")).toBe("true");
    const body = (await res.json()) as {
      processedCount: number;
      queue: Array<{ urgency: string }>;
    };
    expect(body.processedCount).toBe(1);
    expect(body.queue[0]?.urgency).toBe("Critical");
  });
});
