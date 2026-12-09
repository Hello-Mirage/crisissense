import { describe, expect, it } from "vitest";
import { GET, POST } from "./route";

describe("/api/integrations", () => {
  it("GET returns env status booleans", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      telegramEnvConfigured: boolean;
      whatsappEnvConfigured: boolean;
    };
    expect(typeof body.telegramEnvConfigured).toBe("boolean");
    expect(typeof body.whatsappEnvConfigured).toBe("boolean");
  });

  it("POST validates body and executes test/alert previews cleanly", async () => {
    const badJson = new Request("http://localhost/api/integrations", {
      method: "POST",
      body: "{bad",
    });
    expect((await POST(badJson)).status).toBe(400);

    const missingIncident = new Request("http://localhost/api/integrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "alert", channel: "telegram" }),
    });
    expect((await POST(missingIncident)).status).toBe(400);

    const testBoth = new Request("http://localhost/api/integrations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "test", channel: "both" }),
    });
    const res = await POST(testBoth);
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      results: Array<{ channel: string; simulated: boolean }>;
    };
    expect(data.results).toHaveLength(2);
    expect(data.results[0]?.channel).toBe("telegram");
    expect(data.results[1]?.channel).toBe("whatsapp");
  });
});
