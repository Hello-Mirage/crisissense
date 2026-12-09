import { fetchJsonWithTimeout, getErrorMessage } from "./http";
import type { UrgencyLevel } from "./types";

export type MessagingChannel = "telegram" | "whatsapp";

export interface IntegrationConfigInput {
  telegramBotToken?: string;
  telegramChatId?: string;
  whatsappAccessToken?: string;
  whatsappPhoneNumberId?: string;
  whatsappRecipientNumber?: string;
}

export interface CoordinatorAlertInput {
  incidentId: string;
  urgency: UrgencyLevel;
  location: string;
  peopleCount: number | null;
  reason: string;
  suggestedTeams: string[];
  maskedMessage: string;
}

export interface ChannelDispatchResult {
  channel: MessagingChannel;
  sent: boolean;
  simulated: boolean;
  detail: string;
  previewText: string;
}

interface TelegramResponse {
  ok: boolean;
  description?: string;
}

interface WhatsAppResponse {
  messages?: Array<{ id: string }>;
  error?: { message?: string };
}

function isConfiguredValue(val: string | undefined, placeholder: string): boolean {
  return Boolean(val && val.trim().length > 0 && val.trim() !== placeholder);
}

/**
 * Formats a concise, PII-masked, human-verified alert for Telegram or WhatsApp coordinators.
 */
export function formatCoordinatorAlert(payload: CoordinatorAlertInput): string {
  const people =
    payload.peopleCount !== null ? String(payload.peopleCount) : "Not stated";
  const teams =
    payload.suggestedTeams.length > 0
      ? payload.suggestedTeams.join("; ")
      : "Field Assessment Team";

  return [
    `[Krisis Coordinator Alert] ${payload.urgency.toUpperCase()}`,
    `Location: ${payload.location}`,
    `People affected: ${people}`,
    `Reason: ${payload.reason}`,
    `Suggested teams: ${teams}`,
    `Report (masked): ${payload.maskedMessage}`,
    `Ref: ${payload.incidentId} (Operator-verified decision-support alert)`,
  ].join("\n");
}

/**
 * Resolves whether server environment variables are configured (never exposes raw secrets).
 */
export function getServerIntegrationStatus(): {
  telegramEnvConfigured: boolean;
  whatsappEnvConfigured: boolean;
} {
  return {
    telegramEnvConfigured:
      isConfiguredValue(
        process.env.TELEGRAM_BOT_TOKEN,
        "your_telegram_bot_token_here"
      ) &&
      isConfiguredValue(
        process.env.TELEGRAM_CHAT_ID,
        "your_telegram_chat_id_here"
      ),
    whatsappEnvConfigured:
      isConfiguredValue(
        process.env.WHATSAPP_ACCESS_TOKEN,
        "your_whatsapp_access_token_here"
      ) &&
      isConfiguredValue(
        process.env.WHATSAPP_PHONE_NUMBER_ID,
        "your_whatsapp_phone_number_id_here"
      ) &&
      isConfiguredValue(
        process.env.WHATSAPP_RECIPIENT_NUMBER,
        "your_coordinator_whatsapp_number_here"
      ),
  };
}

/**
 * Sends a test or incident alert via the Telegram Bot API, falling back to preview if unconfigured.
 */
export async function sendTelegramAlert(
  messageText: string,
  config: IntegrationConfigInput = {}
): Promise<ChannelDispatchResult> {
  const token = config.telegramBotToken?.trim() || process.env.TELEGRAM_BOT_TOKEN;
  const chatId = config.telegramChatId?.trim() || process.env.TELEGRAM_CHAT_ID;

  if (
    !isConfiguredValue(token, "your_telegram_bot_token_here") ||
    !isConfiguredValue(chatId, "your_telegram_chat_id_here")
  ) {
    return {
      channel: "telegram",
      sent: false,
      simulated: true,
      detail: "Telegram credentials not configured; generated alert preview.",
      previewText: messageText,
    };
  }

  try {
    const endpoint = `https://api.telegram.org/bot${encodeURIComponent(
      token!
    )}/sendMessage`;

    const res = await fetchJsonWithTimeout<TelegramResponse>(
      endpoint,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: messageText,
        }),
      },
      10_000
    );

    if (!res.ok) {
      return {
        channel: "telegram",
        sent: false,
        simulated: true,
        detail: `Telegram API error: ${res.description ?? "rejected"}`,
        previewText: messageText,
      };
    }

    return {
      channel: "telegram",
      sent: true,
      simulated: false,
      detail: "Alert delivered to Telegram coordinator channel.",
      previewText: messageText,
    };
  } catch (err: unknown) {
    return {
      channel: "telegram",
      sent: false,
      simulated: true,
      detail: `Telegram delivery failed (${getErrorMessage(err)}); kept preview locally.`,
      previewText: messageText,
    };
  }
}

/**
 * Sends a test or incident alert via the Meta WhatsApp Cloud API, falling back to preview if unconfigured.
 */
export async function sendWhatsAppAlert(
  messageText: string,
  config: IntegrationConfigInput = {}
): Promise<ChannelDispatchResult> {
  const token =
    config.whatsappAccessToken?.trim() || process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneId =
    config.whatsappPhoneNumberId?.trim() ||
    process.env.WHATSAPP_PHONE_NUMBER_ID;
  const recipient =
    config.whatsappRecipientNumber?.trim() ||
    process.env.WHATSAPP_RECIPIENT_NUMBER;

  if (
    !isConfiguredValue(token, "your_whatsapp_access_token_here") ||
    !isConfiguredValue(phoneId, "your_whatsapp_phone_number_id_here") ||
    !isConfiguredValue(recipient, "your_coordinator_whatsapp_number_here")
  ) {
    return {
      channel: "whatsapp",
      sent: false,
      simulated: true,
      detail: "WhatsApp Cloud API credentials not configured; generated alert preview.",
      previewText: messageText,
    };
  }

  try {
    const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(
      phoneId!
    )}/messages`;

    const res = await fetchJsonWithTimeout<WhatsAppResponse>(
      endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: recipient,
          type: "text",
          text: { body: messageText },
        }),
      },
      10_000
    );

    if (res.error || !res.messages?.length) {
      return {
        channel: "whatsapp",
        sent: false,
        simulated: true,
        detail: `WhatsApp API error: ${res.error?.message ?? "rejected"}`,
        previewText: messageText,
      };
    }

    return {
      channel: "whatsapp",
      sent: true,
      simulated: false,
      detail: "Alert delivered to WhatsApp coordinator.",
      previewText: messageText,
    };
  } catch (err: unknown) {
    return {
      channel: "whatsapp",
      sent: false,
      simulated: true,
      detail: `WhatsApp delivery failed (${getErrorMessage(err)}); kept preview locally.`,
      previewText: messageText,
    };
  }
}
