import { adminFailure, adminJson, requireAdmin } from "@/lib/admin-api";
import { getSiteTemplates } from "@/lib/site-data";

function tashkentDay(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tashkent", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function shiftDay(day: string, amount: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export async function GET(request: Request) {
  const context = await requireAdmin(request);
  if ("error" in context) return context.error;
  const { service } = context;
  try {
    const today = tashkentDay(new Date());
    const start = shiftDay(today, -6);
    const [profiles, premium, events, usages, cloudCards, savedCards, siteTemplates] = await Promise.all([
      service.from("profiles").select("id", { count: "exact", head: true }),
      service.from("profiles").select("id", { count: "exact", head: true }).eq("is_premium", true),
      service.from("analytics_daily").select("day,event,total").gte("day", start).lte("day", today),
      service.from("template_usage_daily").select("template_id,total").gte("day", start).lte("day", today),
      service.from("cloud_cards").select("id", { count: "exact", head: true }),
      service.from("saved_cards").select("id", { count: "exact", head: true }),
      getSiteTemplates(),
    ]);
    if (profiles.error || premium.error || events.error || usages.error || cloudCards.error || savedCards.error) {
      return adminFailure(profiles.error ?? premium.error ?? events.error ?? usages.error ?? cloudCards.error ?? savedCards.error);
    }

    const daily = Array.from({ length: 7 }, (_, index) => {
      const day = shiftDay(today, index - 6);
      return { day, visits: 0, created: 0, shared: 0 };
    });
    const byDay = new Map(daily.map((item) => [item.day, item]));
    for (const row of events.data ?? []) {
      const entry = byDay.get(row.day);
      if (!entry) continue;
      if (row.event === "page_view") entry.visits += Number(row.total);
      else if (row.event === "card_generated") entry.created += Number(row.total);
      else if (row.event === "card_shared") entry.shared += Number(row.total);
    }
    const totals = daily.reduce((sum, item) => ({
      visits: sum.visits + item.visits,
      created: sum.created + item.created,
      shared: sum.shared + item.shared,
    }), { visits: 0, created: 0, shared: 0 });
    const todayStats = byDay.get(today) ?? { visits: 0, created: 0, shared: 0 };
    const usage = new Map<string, number>();
    for (const row of usages.data ?? []) usage.set(row.template_id, (usage.get(row.template_id) ?? 0) + Number(row.total));
    const names = new Map(siteTemplates.map(({ id, title }) => [id, title.uz]));
    const popularTemplates = [...usage].sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([id, count]) => ({ id, name: names.get(id) ?? id, count }));

    return adminJson({
      today: todayStats,
      last7Days: totals,
      daily,
      users: profiles.count ?? 0,
      premiumUsers: premium.count ?? 0,
      sharedCards: cloudCards.count ?? 0,
      savedCards: savedCards.count ?? 0,
      popularTemplates,
    });
  } catch (error) {
    return adminFailure(error);
  }
}
