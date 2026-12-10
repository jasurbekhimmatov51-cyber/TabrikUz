import { randomBytes } from "node:crypto";
import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";

const token = process.env.TELEGRAM_PREMIUM_BOT_TOKEN;
if (!token || !/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) {
  console.error("Set a valid TELEGRAM_PREMIUM_BOT_TOKEN in the guardian's private environment first.");
  process.exit(1);
}

const startCode = `setup_${randomBytes(16).toString("hex")}`;
console.log(`From the parent/guardian's Telegram account, open the new bot and send: /start ${startCode}`);
const prompt = readline.createInterface({ input: stdin, output: stdout });
await prompt.question("After sending the code, press Enter here to check privately: ");
prompt.close();

let offset;
const deadline = Date.now() + 5 * 60_000;
while (Date.now() < deadline) {
  const query = new URLSearchParams({ timeout: "10", allowed_updates: JSON.stringify(["message"]) });
  if (offset !== undefined) query.set("offset", String(offset));
  let result;
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/getUpdates?${query}`, {
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    });
    result = await response.json();
    if (!response.ok || result?.ok !== true || !Array.isArray(result?.result)) throw new Error("Telegram did not return updates.");
  } catch {
    console.error("Could not check Telegram setup. Confirm the token and that no webhook is registered yet.");
    process.exit(1);
  }

  for (const update of result.result) {
    if (Number.isSafeInteger(update?.update_id)) offset = update.update_id + 1;
    const message = update?.message;
    if (message?.chat?.type === "private" && message?.from?.is_bot !== true &&
        typeof message?.text === "string" && message.text.trim() === `/start ${startCode}` &&
        Number.isSafeInteger(message.chat.id) && message.chat.id > 0) {
      console.log(`TELEGRAM_PREMIUM_ADMIN_CHAT_ID=${message.chat.id}`);
      console.log("Copy that ID directly into the guardian-managed Vercel environment settings; do not post it publicly.");
      process.exit(0);
    }
  }
}
console.error("No matching setup message arrived within five minutes. Run the script again to get a fresh code.");
process.exit(1);
