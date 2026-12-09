import { afterEach, describe, expect, it } from "vitest";
import { POST } from "./route";

describe("POST /api/auth", () => {
  const origPasscode = process.env.ADMIN_PASSCODE;

  afterEach(() => {
    if (origPasscode === undefined) delete process.env.ADMIN_PASSCODE;
    else process.env.ADMIN_PASSCODE = origPasscode;
  });

  it("returns 400 on malformed JSON or missing credentials", async () => {
    const badJson = new Request("http://localhost/api/auth", {
      method: "POST",
      body: "{bad",
    });
    expect((await POST(badJson)).status).toBe(400);

    const missing = new Request("http://localhost/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operatorName: "", passcode: "" }),
    });
    expect((await POST(missing)).status).toBe(400);
  });

  it("returns 401 on wrong passcode and 200 on valid passcode", async () => {
    delete process.env.ADMIN_PASSCODE;

    const wrong = new Request("http://localhost/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        operatorName: "Control Room Admin",
        passcode: "wrong-pass",
      }),
    });
    expect((await POST(wrong)).status).toBe(401);

    const valid = new Request("http://localhost/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        operatorName: "Control Room Admin",
        passcode: "krisis-ops-2026",
      }),
    });
    const res = await POST(valid);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      authenticated: boolean;
      operatorName: string;
    };
    expect(body.authenticated).toBe(true);
    expect(body.operatorName).toBe("Control Room Admin");
  });
});
