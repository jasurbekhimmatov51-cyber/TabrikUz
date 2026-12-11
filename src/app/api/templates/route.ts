import { NextResponse } from "next/server";
import { getSiteTemplates } from "@/lib/site-data";

export async function GET() {
  return NextResponse.json({ templates: await getSiteTemplates() }, {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=60" },
  });
}
