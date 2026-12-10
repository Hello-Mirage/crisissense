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

async function dispatchChannelRequest<T>(options: {
  channel: MessagingChannel;
  label: string;
  messageText: string;
  endpoint: string;
  headers: Record<string, string>;
  body: unknown;
  parseError: (res: T) => string | null;
  successDetail: string;
}): Promise<ChannelDispatchResult> {
  try {
    const res = await fetchJsonWithTimeout<T>(
      options.endpoint,
      {
        method: "POST",
        headers: options.headers,
        body: JSON.stringify(options.body),
      },
      10_000
    );

    const apiError = options.parseError(res);
    if (apiError !== null) {
      return {
        channel: options.channel,
        sent: false,
        simulated: true,
        detail: `${options.label} API error: ${apiError}`,
        previewText: options.messageText,
      };
    }

    return {
      channel: options.channel,
      sent: true,
      simulated: false,
      detail: options.successDetail,
      previewText: options.messageText,
    };
  } catch (err: unknown) {
    return {
      channel: options.channel,
      sent: false,
      simulated: true,
      detail: `${options.label} delivery failed (${getErrorMessage(err)}); kept preview locally.`,
      previewText: options.messageText,
    };
  }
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

  return dispatchChannelRequest<TelegramResponse>({
    channel: "telegram",
    label: "Telegram",
    messageText,
    endpoint: `https://api.telegram.org/bot${encodeURIComponent(token!)}/sendMessage`,
    headers: { "Content-Type": "application/json" },
    body: { chat_id: chatId, text: messageText },
    parseError: (res) => (res.ok ? null : res.description ?? "rejected"),
    successDetail: "Alert delivered to Telegram coordinator channel.",
  });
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

  return dispatchChannelRequest<WhatsAppResponse>({
    channel: "whatsapp",
    label: "WhatsApp",
    messageText,
    endpoint: `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId!)}/messages`,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: {
      messaging_product: "whatsapp",
      to: recipient,
      type: "text",
      text: { body: messageText },
    },
    parseError: (res) =>
      res.error || !res.messages?.length
        ? res.error?.message ?? "rejected"
        : null,
    successDetail: "Alert delivered to WhatsApp coordinator.",
  });
}
