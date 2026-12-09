import { NextResponse } from "next/server";
import { z } from "zod";
import { MAX_MESSAGE_LENGTH } from "@/lib/constants";
import { getErrorMessage } from "@/lib/http";
import {
  formatCoordinatorAlert,
  getServerIntegrationStatus,
  sendTelegramAlert,
  sendWhatsAppAlert,
} from "@/lib/integrations";

export const runtime = "edge";

const IntegrationConfigSchema = z
  .object({
    telegramBotToken: z.string().max(200).optional(),
    telegramChatId: z.string().max(100).optional(),
    whatsappAccessToken: z.string().max(400).optional(),
    whatsappPhoneNumberId: z.string().max(100).optional(),
    whatsappRecipientNumber: z.string().max(40).optional(),
  })
  .optional();

const IntegrationPostSchema = z.object({
  action: z.enum(["test", "alert"]),
  channel: z.enum(["telegram", "whatsapp", "both"]),
  config: IntegrationConfigSchema,
  incident: z
    .object({
      incidentId: z.string().trim().min(1).max(64),
      urgency: z.enum(["Critical", "High", "Medium", "Low"]),
      location: z.string().trim().min(1).max(200),
      peopleCount: z.number().int().nonnegative().nullable(),
      reason: z.string().trim().min(1).max(500),
      suggestedTeams: z.array(z.string().trim().min(1).max(200)).max(10),
      maskedMessage: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH),
    })
    .optional(),
});

export async function GET() {
  return NextResponse.json(getServerIntegrationStatus(), {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch (err: unknown) {
    return NextResponse.json(
      { error: `Invalid JSON body: ${getErrorMessage(err)}` },
      { status: 400 }
    );
  }

  const parsed = IntegrationPostSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid integration request payload." },
      { status: 400 }
    );
  }

  const { action, channel, config, incident } = parsed.data;

  if (action === "alert" && !incident) {
    return NextResponse.json(
      { error: "Verified incident details are required for coordinator alert." },
      { status: 400 }
    );
  }

  const messageText =
    action === "alert" && incident
      ? formatCoordinatorAlert(incident)
      : "[Krisis Settings Test] Coordinator connection verified by Control Room Admin.";

  const results = [];
  if (channel === "telegram" || channel === "both") {
    results.push(await sendTelegramAlert(messageText, config));
  }
  if (channel === "whatsapp" || channel === "both") {
    results.push(await sendWhatsAppAlert(messageText, config));
  }

  return NextResponse.json({ results }, { status: 200 });
}
