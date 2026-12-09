import { NextResponse } from "next/server";
import { z } from "zod";
import { getErrorMessage } from "@/lib/http";

export const runtime = "edge";

const DEFAULT_DEMO_PASSCODE = "krisis-ops-2026";

const LoginRequestSchema = z.object({
  operatorName: z.string().trim().min(1).max(80),
  passcode: z.string().min(1).max(120),
});

function resolveExpectedPasscode(): string {
  const configured = process.env.ADMIN_PASSCODE?.trim();
  if (!configured || configured === "your_admin_passcode_here") {
    return DEFAULT_DEMO_PASSCODE;
  }
  return configured;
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

  const parsed = LoginRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Operator name and passcode are required." },
      { status: 400 }
    );
  }

  const expected = resolveExpectedPasscode();
  if (parsed.data.passcode !== expected) {
    return NextResponse.json(
      { error: "Invalid admin access passcode." },
      { status: 401 }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      operatorName: parsed.data.operatorName,
      role: "Control Room Admin",
    },
    { status: 200 }
  );
}
