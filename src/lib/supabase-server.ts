import { createServerClient } from "@supabase/ssr";
import { createClient, type User } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { authCookieOptions } from "@/lib/supabase-cookie-options";
import { supabasePublicConfig } from "@/lib/supabase-public";

export function hasSupabase() {
  return Boolean(supabasePublicConfig());
}

export function hasSupabaseService() {
  return Boolean((process.env.NEXT_PUBLIC_SUPABASE_URL || supabasePublicConfig()?.url) && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY));
}

export async function hasGoogleAuth() {
  const config = supabasePublicConfig();
  if (!config || process.env.GOOGLE_AUTH_ENABLED?.toLowerCase().trim() === "false") return false;

  try {
    const settings = await fetch(new URL("/auth/v1/settings", config.url), {
      headers: { apikey: config.key },
      next: { revalidate: 30 },
      signal: AbortSignal.timeout(2_500),
    });
    if (!settings.ok) return false;
    const { external } = await settings.json();
    return external?.google === true;
  } catch {
    return false;
  }
}

export function hasPasswordAuth() {
  return hasSupabase() && process.env.PASSWORD_AUTH_ENABLED?.trim().toLowerCase() !== "false";
}

export function hasPasswordSignup() {
  return hasPasswordAuth() && process.env.PASSWORD_SIGNUP_ENABLED?.trim().toLowerCase() === "true";
}

export async function createSessionClient({ verifierOnly = false } = {}) {
  const credentials = supabasePublicConfig();
  if (!credentials) return null;
  const [store, requestHeaders] = await Promise.all([cookies(), headers()]);
  const canPersist = (name: string) => !verifierOnly || /-code-verifier(?:\.\d+)?$/.test(name);
  return createServerClient(credentials.url, credentials.key, {
    cookieOptions: authCookieOptions(requestHeaders),
    cookies: {
      getAll: () => store.getAll().filter(({ name }) => canPersist(name)),
      setAll: (updates) => {
        try {
          for (const { name, value, options } of updates) {
            // Pending signup verifiers have the same cookie shape for new and existing accounts.
            if (canPersist(name) && (!verifierOnly || options.maxAge !== 0)) store.set(name, value, options);
          }
        } catch {
          // Server components are read-only. Route handlers and the proxy can refresh cookies.
        }
      },
    },
  });
}

export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || supabasePublicConfig()?.url;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } }) : null;
}

export async function getCurrentUser(client?: Awaited<ReturnType<typeof createSessionClient>>) {
  const session = client === undefined ? await createSessionClient() : client;
  if (!session) return null;
  const { data, error } = await session.auth.getUser();
  return error ? null : data.user;
}

export function isAdmin(user: User | null) {
  return user?.app_metadata?.role === "admin";
}
