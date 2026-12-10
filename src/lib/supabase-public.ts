// The production publishable key is used with RLS and carries no administrative permissions.
export function supabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (url || key) return url && key ? { url, key } : null;
  if (process.env.VERCEL_ENV !== "production" || process.env.NEXT_PUBLIC_SITE_URL !== "https://tabriklar.vercel.app") return null;
  return {
    url: "https://jtqyyzfifvclfmpedifo.supabase.co",
    key: "sb_publishable_FWlHaVSEmZF4Mg_L7OTDeA_Mxx93cFE",
  };
}
