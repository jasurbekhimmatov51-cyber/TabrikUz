import "server-only";

export function telegramPremiumSupportConfigured() {
  const username = process.env.NEXT_PUBLIC_PREMIUM_TELEGRAM_USERNAME?.trim().replace(/^@/, "");
  const token = process.env.TELEGRAM_PREMIUM_BOT_TOKEN;
  const secret = process.env.TELEGRAM_PREMIUM_WEBHOOK_SECRET;
  const adminChatId = process.env.TELEGRAM_PREMIUM_ADMIN_CHAT_ID;
  return Boolean(
    username && /^[a-z0-9_]{5,32}$/i.test(username) &&
    token && /^\d+:[A-Za-z0-9_-]{20,}$/.test(token) &&
    secret && /^[A-Za-z0-9_-]{24,256}$/.test(secret) &&
    adminChatId && /^\d{1,16}$/.test(adminChatId) &&
    process.env.TELEGRAM_PREMIUM_WEBHOOK_READY?.trim().toLowerCase() === "true"
  );
}
