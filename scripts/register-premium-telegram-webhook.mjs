const token = process.env.TELEGRAM_PREMIUM_BOT_TOKEN;
const secret = process.env.TELEGRAM_PREMIUM_WEBHOOK_SECRET;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "");

if (!token || !/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) {
  console.error("Set a valid TELEGRAM_PREMIUM_BOT_TOKEN in your private environment first.");
  process.exit(1);
}
if (!secret || !/^[A-Za-z0-9_-]{24,256}$/.test(secret)) {
  console.error("Set a random 24–256 character TELEGRAM_PREMIUM_WEBHOOK_SECRET in your private environment first.");
  process.exit(1);
}
if (!siteUrl || !siteUrl.startsWith("https://") || /\s/.test(siteUrl)) {
  console.error("Set NEXT_PUBLIC_SITE_URL to the deployed HTTPS site origin first.");
  process.exit(1);
}

const response = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    url: `${siteUrl}/api/telegram/premium-support`,
    secret_token: secret,
    allowed_updates: ["message"],
    drop_pending_updates: false,
  }),
  signal: AbortSignal.timeout(15_000),
  cache: "no-store",
});
const result = await response.json().catch(() => null);
if (!response.ok || result?.ok !== true) {
  console.error("Telegram did not accept the webhook. Check the BotFather token, secret, and deployed HTTPS URL in the private settings.");
  process.exit(1);
}
console.log("Premium support webhook registered successfully. No token or webhook URL was printed.");
