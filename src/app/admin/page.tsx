import type { Metadata } from "next";
import AdminPanel from "@/components/admin-panel";
import { getCurrentUser, hasGoogleAuth, hasPasswordAuth, isAdmin } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "Admin • TabrikUz", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (user && !isAdmin(user)) return <main className="grid min-h-screen place-items-center bg-[#f6f3fc] p-4"><div className="rounded-2xl bg-white p-7 text-center shadow"><h1 className="text-2xl font-bold">Admin huquqi kerak</h1><p className="mt-2 text-slate-600">Bu hisob administrator sifatida belgilanmagan.</p><a className="mt-5 inline-block text-violet-700" href="/">Saytga qaytish</a></div></main>;
  const [googleEnabled, passwordEnabled] = await Promise.all([hasGoogleAuth(), Promise.resolve(hasPasswordAuth())]);
  return <AdminPanel isAdmin={isAdmin(user)} googleEnabled={!user && googleEnabled} passwordEnabled={!user && passwordEnabled} />;
}
