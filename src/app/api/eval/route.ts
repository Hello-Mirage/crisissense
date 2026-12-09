import { NextResponse } from "next/server";
import { runTrustEvaluation } from "@/lib/evalDataset";
import { getErrorMessage } from "@/lib/http";

export const runtime = "edge";

export async function GET() {
  try {
    const metrics = await runTrustEvaluation(process.env.GEMINI_API_KEY);
    return NextResponse.json(metrics, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: getErrorMessage(err) },
      { status: 500 }
    );
  }
}
