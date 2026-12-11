"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { BarChart3, Gift, ImagePlus, LayoutTemplate, LogOut, Save, Settings, ShieldCheck, Trash2, Users } from "lucide-react";
import { templates, categories } from "@/lib/catalog";

type Tab = "overview" | "templates" | "greetings" | "users" | "settings";
type Greeting = { id: string; template_id: string; recipient: string; message: string; created_at: string; shared_at: string | null };
type Account = { id: string; email: string; created_at: string; premium: boolean };
type SettingsData = { premium_price_uzs: number; site_title: string; site_description: string; banner_enabled: boolean; banner_text: string };
type TemplateRow = { id: string; name_uz: string; category: string; image_url: string | null; premium: boolean; active: boolean };

const card = "rounded-2xl border border-purple-100 bg-white p-5 shadow-sm";
const input = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100";
const button = "inline-flex items-center justify-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-50";

export default function AdminPanel({ googleEnabled, passwordEnabled, isAdmin }: { googleEnabled: boolean; passwordEnabled: boolean; isAdmin: boolean }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [greetings, setGreetings] = useState<Greeting[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [templateOverrides, setTemplateOverrides] = useState<TemplateRow[]>([]);
  const [customTemplates, setCustomTemplates] = useState<TemplateRow[]>([]);
  const [settings, setSettings] = useState<SettingsData>({ premium_price_uzs: 10000, site_title: "TabrikUz — Quvonchni ulashing!", site_description: "Bayramlar uchun shaxsiy tabriknoma yarating va quvonchni ulashing.", banner_enabled: false, banner_text: "" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [draft, setDraft] = useState({ name: "", category: "birthday", premium: true, image: null as File | null });

  async function load(nextTab: Tab) {
    setError(""); setMessage("");
    const endpoints: Record<Tab, string> = { overview: "/api/admin/overview", greetings: "/api/admin/greetings", users: "/api/admin/users", templates: "/api/admin/templates", settings: "/api/admin/settings" };
    try {
      const response = await fetch(endpoints[nextTab], { cache: "no-store" });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status === 503 ? "Vercel’da Supabase server secret sozlanmagan." : "Ma’lumot yuklanmadi. Admin huquqi va Supabase sozlamalarini tekshiring.");
      if (nextTab === "overview") setOverview(data);
      else if (nextTab === "greetings") setGreetings(data.greetings ?? []);
      else if (nextTab === "users") setAccounts(data.users ?? []);
      else if (nextTab === "templates") {
        setTemplateOverrides(data.templates ?? []);
        setCustomTemplates((data.templates ?? []).filter((item: TemplateRow) => item.id.startsWith("custom-")));
      } else if (nextTab === "settings") setSettings(data);
    } catch (caught) { setError(caught instanceof Error ? caught.message : "So‘rov bajarilmadi."); }
  }

  useEffect(() => { if (isAdmin) void load("overview"); }, [isAdmin]);
  useEffect(() => { if (isAdmin) void load(tab); }, [tab, isAdmin]);

  async function mutate(url: string, init: RequestInit, done: () => void) {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(url, { ...init, cache: "no-store" });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(response.status === 503 ? "Supabase server secret yo‘q yoki migratsiya bajarilmagan." : "Amal bajarilmadi.");
      done(); setMessage("Saqlandi.");
    } catch (caught) { setError(caught instanceof Error ? caught.message : "So‘rov bajarilmadi."); }
    finally { setBusy(false); }
  }

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.ok) throw new Error("Email yoki parol xato, yoki kirish sozlanmagan.");
      window.location.reload();
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Kirish amalga oshmadi."); }
    finally { setBusy(false); }
  }

  const overrideById = useMemo(() => new Map(templateOverrides.map((row) => [row.id, row])), [templateOverrides]);
  const menu: { id: Tab; title: string; Icon: typeof BarChart3 }[] = [
    { id: "overview", title: "Bosh panel", Icon: BarChart3 }, { id: "templates", title: "Shablonlar", Icon: LayoutTemplate },
    { id: "greetings", title: "Tabriklar", Icon: Gift }, { id: "users", title: "Foydalanuvchilar", Icon: Users }, { id: "settings", title: "Sozlamalar", Icon: Settings },
  ];

  if (!isAdmin) return <main className="grid min-h-screen place-items-center bg-[#f6f3fc] p-4 text-slate-900">
    <section className={`${card} w-full max-w-md p-7`}>
      <div className="mb-4 flex items-center gap-3"><span className="rounded-2xl bg-violet-100 p-3 text-violet-700"><ShieldCheck /></span><div><p className="text-sm text-slate-500">TabrikUz</p><h1 className="text-2xl font-bold">Admin kirishi</h1></div></div>
      <p className="mb-5 text-sm text-slate-600">Davom etish uchun administrator hisobingizga kiring.</p>
      {passwordEnabled && <form className="space-y-3" onSubmit={(event) => void signIn(event)}>
        <input className={input} type="email" autoComplete="username" placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} required />
        <input className={input} type="password" autoComplete="current-password" placeholder="Parol" value={password} onChange={(event) => setPassword(event.target.value)} required />
        <button className={`${button} w-full`} disabled={busy}>Kirish</button>
      </form>}
      {googleEnabled && <a className={`${button} mt-3 w-full bg-slate-900 hover:bg-slate-800`} href={`/auth/google?next=${encodeURIComponent("/admin")}`}>Google orqali kirish</a>}
      {!passwordEnabled && !googleEnabled && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Kirish usullari sozlanmagan.</p>}
      {error && <p className="mt-3 text-sm text-red-700" role="alert">{error}</p>}
      <a className="mt-5 inline-block text-sm font-semibold text-violet-700" href="/">← Saytga qaytish</a>
    </section>
  </main>;

  return <main className="min-h-screen bg-[#f6f3fc] text-slate-900">
    <header className="border-b border-purple-100 bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
      <div><a href="/" className="text-sm font-semibold text-violet-700">← Saytga qaytish</a><h1 className="mt-1 text-2xl font-bold">TabrikUz <span className="font-medium text-slate-400">/ Admin</span></h1></div>
      <form action="/auth/signout" method="post"><input type="hidden" name="next" value="/admin"/><button className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"><LogOut className="mr-2 inline" size={16}/>Chiqish</button></form>
    </div></header>
    <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[220px_1fr]">
      <nav className="flex gap-2 overflow-auto lg:flex-col" aria-label="Admin bo‘limlari">{menu.map(({ id, title, Icon }) => <button key={id} onClick={() => setTab(id)} className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${tab === id ? "bg-violet-700 text-white" : "bg-white text-slate-700 hover:bg-violet-50"}`}><Icon size={17}/>{title}</button>)}</nav>
      <section className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold uppercase tracking-wider text-violet-700">Boshqaruv</p><h2 className="text-2xl font-bold">{menu.find((item) => item.id === tab)?.title}</h2></div><button className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold" onClick={() => void load(tab)}>Yangilash</button></div>
        {error && <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">{error}</p>}
        {message && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{message}</p>}
        {tab === "overview" && <Overview data={overview} />}
        {tab === "templates" && <div className="space-y-5">
          <form className={`${card} grid gap-3 md:grid-cols-2`} onSubmit={(event) => {
            event.preventDefault(); const form = new FormData(); form.set("name", draft.name); form.set("category", draft.category); form.set("premium", String(draft.premium)); if (draft.image) form.set("image", draft.image);
            void mutate("/api/admin/templates", { method: "POST", body: form }, () => { setDraft({ name: "", category: "birthday", premium: true, image: null }); void load("templates"); });
          }}>
            <h3 className="text-lg font-bold md:col-span-2">Yangi shablon qo‘shish</h3><input className={input} placeholder="Nomi" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required minLength={2}/>
            <select className={input} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>{categories.filter(({id})=>id!=="all").map(({id,label})=><option key={id} value={id}>{label.uz}</option>)}</select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={draft.premium} onChange={(event) => setDraft({ ...draft, premium: event.target.checked })}/>Premium shablon</label>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-violet-700"><ImagePlus size={18}/>Rasm tanlash<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setDraft({ ...draft, image: event.target.files?.[0] ?? null })}/><span className="font-normal text-slate-500">{draft.image?.name ?? "JPG / PNG / WebP, 5 MB gacha"}</span></label>
            <button className={`${button} md:col-span-2`} disabled={busy || !draft.image}>Saqlash</button>
          </form>
          <div className={`${card} overflow-hidden p-0`}><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-slate-50"><tr><th className="p-3">Dizayn</th><th className="p-3">Nomi</th><th className="p-3">Bayram</th><th className="p-3">Tarif</th><th className="p-3">Saytda</th><th className="p-3">Amal</th></tr></thead><tbody>{[...templates.map((item)=>({id:item.id,name_uz:item.title.uz,category:item.category,image_url:item.image,premium:Boolean(item.premium),active:true})),...customTemplates].map((row)=>{
            const override=overrideById.get(row.id); const title=override?.name_uz ?? row.name_uz; const category=override?.category ?? row.category; const premium=override?.premium ?? row.premium; const active=override?.active ?? true;
            return <tr className="border-t border-slate-100" key={row.id}><td className="p-3"><img className="h-12 w-16 rounded-lg object-cover" src={override?.image_url ?? row.image_url ?? "/art/gift.webp"} alt=""/></td><td className="p-3"><input className="w-44 rounded-lg border border-slate-200 px-2 py-1.5" defaultValue={title} aria-label="Shablon nomi" onBlur={(event)=>{if(event.target.value.trim()!==title){const form=new FormData();form.set("name",event.target.value.trim());void mutate(`/api/admin/templates/${row.id}`,{method:"PATCH",body:form},()=>void load("templates"));}}}/><div className="text-xs text-slate-400">{row.id}</div></td><td className="p-3"><select className="rounded-lg border px-2 py-1.5" value={category} onChange={(event)=>{const form=new FormData();form.set("category",event.target.value);void mutate(`/api/admin/templates/${row.id}`,{method:"PATCH",body:form},()=>void load("templates"));}}>{categories.filter(({id})=>id!=="all").map(({id,label})=><option key={id} value={id}>{label.uz}</option>)}</select></td><td className="p-3"><button className="rounded-full bg-violet-50 px-3 py-1 text-violet-800" onClick={()=>{const form=new FormData();form.set("premium",String(!premium));void mutate(`/api/admin/templates/${row.id}`,{method:"PATCH",body:form},()=>void load("templates"));}}>{premium?"Premium":"Bepul"}</button></td><td className="p-3"><button className="rounded-full border px-3 py-1 text-xs" onClick={()=>{const form=new FormData();form.set("active",String(!active));void mutate(`/api/admin/templates/${row.id}`,{method:"PATCH",body:form},()=>void load("templates"));}}>{active?"Ko‘rinadi":"Yashirilgan"}</button></td><td className="p-3"><button className="rounded-lg border px-2 py-1 text-red-700" onClick={()=>void mutate(`/api/admin/templates/${row.id}`,{method:"DELETE"},()=>void load("templates"))}><Trash2 size={16}/><span className="sr-only">O‘chirish</span></button></td></tr>;
          })}</tbody></table></div></div>
        </div>}
        {tab === "greetings" && <div className={`${card} overflow-hidden p-0`}><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-slate-50"><tr><th className="p-3">Sana</th><th className="p-3">Qabul qiluvchi</th><th className="p-3">Shablon</th><th className="p-3">Ulashildi</th><th className="p-3">Amal</th></tr></thead><tbody>{greetings.map((item)=><tr className="border-t" key={item.id}><td className="p-3">{new Date(item.created_at).toLocaleString("uz-UZ")}</td><td className="p-3">{item.recipient||"—"}</td><td className="p-3">{item.template_id}</td><td className="p-3">{item.shared_at?"Ha":"Yo‘q"}</td><td className="p-3"><button className="text-red-700" onClick={()=>void mutate(`/api/admin/greetings?id=${item.id}`,{method:"DELETE"},()=>void load("greetings"))}><Trash2 size={16}/></button></td></tr>)}</tbody></table>{!greetings.length&&<p className="p-5 text-slate-500">Saqlangan bulut tabriklari hozircha yo‘q.</p>}</div></div>}
        {tab === "users" && <div className={`${card} overflow-x-auto p-0`}><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50"><tr><th className="p-3">Email</th><th className="p-3">Ro‘yxatdan o‘tgan</th><th className="p-3">Premium</th></tr></thead><tbody>{accounts.map((user)=><tr className="border-t" key={user.id}><td className="p-3">{user.email||"Telegram hisobi"}</td><td className="p-3">{new Date(user.created_at).toLocaleDateString("uz-UZ")}</td><td className="p-3"><button className="rounded-full bg-violet-50 px-3 py-1 text-violet-800" onClick={()=>void mutate("/api/admin/users",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:user.id,premium:!user.premium})},()=>void load("users"))}>{user.premium?"Premium":"Bepul"} · almashtirish</button></td></tr>)}</tbody></table>{!accounts.length&&<p className="p-5 text-slate-500">Foydalanuvchilar topilmadi.</p>}</div>}
        {tab === "settings" && <form className={`${card} grid gap-4 md:max-w-3xl`} onSubmit={(event)=>{event.preventDefault();void mutate("/api/admin/settings",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({premiumPriceUzs:Number(settings.premium_price_uzs),siteTitle:settings.site_title,siteDescription:settings.site_description,bannerEnabled:settings.banner_enabled,bannerText:settings.banner_text})},()=>void load("settings"));}}>
          <label className="grid gap-1 text-sm font-semibold">Premium narxi (so‘m)<input className={input} type="number" min={1000} max={10000000} step={1000} value={settings.premium_price_uzs} onChange={(event)=>setSettings({...settings,premium_price_uzs:Number(event.target.value)})}/></label>
          <label className="grid gap-1 text-sm font-semibold">Sayt sarlavhasi<input className={input} maxLength={100} value={settings.site_title} onChange={(event)=>setSettings({...settings,site_title:event.target.value})}/></label>
          <label className="grid gap-1 text-sm font-semibold">Sayt tavsifi<textarea className={input} rows={3} maxLength={300} value={settings.site_description} onChange={(event)=>setSettings({...settings,site_description:event.target.value})}/></label>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={settings.banner_enabled} onChange={(event)=>setSettings({...settings,banner_enabled:event.target.checked})}/>Bayram bannerini yoqish</label>
          <label className="grid gap-1 text-sm font-semibold">Banner matni<input className={input} maxLength={180} value={settings.banner_text} onChange={(event)=>setSettings({...settings,banner_text:event.target.value})}/></label>
          <button className={button} disabled={busy}><Save size={17}/>Sozlamalarni saqlash</button>
        </form>}
      </section>
    </div>
  </main>;
}

function Overview({ data }: { data: Record<string, unknown> | null }) {
  if (!data) return <p className={`${card} text-slate-500`}>Ma’lumot yuklanmoqda…</p>;
  const today = data.today as { visits: number; created: number; shared: number } | undefined;
  const last = data.last7Days as { visits: number; created: number; shared: number } | undefined;
  const popular = (data.popularTemplates as { id: string; name: string; count: number }[] | undefined) ?? [];
  const metrics = [["Bugungi tashriflar", today?.visits ?? 0],["7 kunlik tashriflar",last?.visits??0],["Yaratilgan tabriklar",last?.created??0],["Ulashilgan tabriklar",last?.shared??0],["Foydalanuvchilar",Number(data.users??0)],["Premium",Number(data.premiumUsers??0)]];
  return <><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{metrics.map(([name,value])=><article className={card} key={name}><p className="text-sm text-slate-500">{name}</p><p className="mt-2 text-3xl font-bold text-violet-800">{Number(value).toLocaleString("uz-UZ")}</p></article>)}</div><section className={card}><h3 className="mb-3 font-bold">Ommabop shablonlar · 7 kun</h3>{popular.length?<ol className="space-y-2">{popular.map((item,index)=><li className="flex justify-between gap-3 border-b py-2" key={item.id}><span>{index+1}. {item.name}</span><b>{item.count}</b></li>)}</ol>:<p className="text-sm text-slate-500">Hozircha statistika yo‘q.</p>}</section></>;
}
