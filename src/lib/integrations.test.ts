import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatCoordinatorAlert,
  getServerIntegrationStatus,
  sendTelegramAlert,
  sendWhatsAppAlert,
} from "./integrations";

describe("integrations (Telegram & WhatsApp)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
    delete process.env.WHATSAPP_ACCESS_TOKEN;
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    delete process.env.WHATSAPP_RECIPIENT_NUMBER;
  });

  it("formats PII-masked coordinator alert", () => {
    const msg = formatCoordinatorAlert({
      incidentId: "inc-1",
      urgency: "Critical",
      location: "Salt Lake Sector V, Kolkata",
      peopleCount: 5,
      reason: "5 people trapped on roof",
      suggestedTeams: ["1. NDRF Boat Unit"],
      maskedMessage: "Salt Lake 5 log [PHONE_***10]",
    });
    expect(msg).toContain("CRITICAL");
    expect(msg).toContain("Salt Lake Sector V, Kolkata");
    expect(msg).toContain("[PHONE_***10]");
  });

  it("reports server env status safely without exposing secrets", () => {
    expect(getServerIntegrationStatus()).toEqual({
      telegramEnvConfigured: false,
      whatsappEnvConfigured: false,
    });

    process.env.TELEGRAM_BOT_TOKEN = "token";
    process.env.TELEGRAM_CHAT_ID = "-100123";
    process.env.WHATSAPP_ACCESS_TOKEN = "wa-token";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "12345";
    process.env.WHATSAPP_RECIPIENT_NUMBER = "919876543210";

    expect(getServerIntegrationStatus()).toEqual({
      telegramEnvConfigured: true,
      whatsappEnvConfigured: true,
    });
  });

  it("sends Telegram alerts and handles unconfigured, rejected, and error states", async () => {
    const preview = await sendTelegramAlert("Test message");
    expect(preview.simulated).toBe(true);
    expect(preview.sent).toBe(false);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true }),
      })
    );
    const ok = await sendTelegramAlert("Alert", {
      telegramBotToken: "tok",
      telegramChatId: "123",
    });
    expect(ok.sent).toBe(true);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: false, description: "forbidden" }),
      })
    );
    const rej = await sendTelegramAlert("Alert", {
      telegramBotToken: "tok",
      telegramChatId: "123",
    });
    expect(rej.sent).toBe(false);
    expect(rej.detail).toContain("forbidden");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValueOnce(new Error("timeout"))
    );
    const err = await sendTelegramAlert("Alert", {
      telegramBotToken: "tok",
      telegramChatId: "123",
    });
    expect(err.sent).toBe(false);
    expect(err.detail).toContain("timeout");
  });

  it("sends WhatsApp alerts and handles unconfigured, rejected, and error states", async () => {
    const preview = await sendWhatsAppAlert("Test message");
    expect(preview.simulated).toBe(true);
    expect(preview.sent).toBe(false);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ messages: [{ id: "wamid.123" }] }),
      })
    );
    const ok = await sendWhatsAppAlert("Alert", {
      whatsappAccessToken: "wa-tok",
      whatsappPhoneNumberId: "111",
      whatsappRecipientNumber: "919999999999",
    });
    expect(ok.sent).toBe(true);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ error: { message: "Invalid token" } }),
      })
    );
    const rej = await sendWhatsAppAlert("Alert", {
      whatsappAccessToken: "wa-tok",
      whatsappPhoneNumberId: "111",
      whatsappRecipientNumber: "919999999999",
    });
    expect(rej.sent).toBe(false);
    expect(rej.detail).toContain("Invalid token");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValueOnce(new Error("WA down"))
    );
    const err = await sendWhatsAppAlert("Alert", {
      whatsappAccessToken: "wa-tok",
      whatsappPhoneNumberId: "111",
      whatsappRecipientNumber: "919999999999",
    });
    expect(err.sent).toBe(false);
    expect(err.detail).toContain("WA down");
  });
});
