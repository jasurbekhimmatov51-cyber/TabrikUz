import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-data";

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json(settings, { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=60" } });
}
