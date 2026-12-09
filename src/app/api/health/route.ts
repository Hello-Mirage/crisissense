import { NextResponse } from "next/server";
import { APP_NAME } from "@/lib/constants";

export const runtime = "edge";

export async function GET() {
  return NextResponse.json(
    {
      status: "ok",
      app: APP_NAME,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
