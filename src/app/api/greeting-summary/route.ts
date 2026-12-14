import { createSessionClient } from "@/lib/supabase-server"
import { sameOrigin } from "@/lib/request-validation"

async function totals(action: string | null) {
  try {
    const db = await createSessionClient()
    if (db) {
      const { data, error } = await db.rpc("greeting_summary", { action })
      if (!error && data) return Response.json(data, { headers: { "Cache-Control": "no-store" } })
    }
  } catch {}
  return Response.json(null, {status:503})
}
export function GET() { return totals(null) }
export async function POST(req:Request) {
  if (!sameOrigin(req)) return new Response(null,{status:403})
  const action = await req.text()
  if (action !== "created" && action !== "viewed") return new Response(null,{status:400})
  return totals(action)
}
