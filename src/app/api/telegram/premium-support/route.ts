import { timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";

type TelegramMessage = {
  text?: unknown;
  chat?: { id?: unknown; type?: unknown };
  from?: { id?: unknown; first_name?: unknown; username?: unknown; is_bot?: unknown };
  contact?: unknown;
};

type TelegramUpdate = { update_id?: unknown; message?: TelegramMessage };

const maxMessageLength = 1000;
const recentUpdates = new Map<number, number>();

function genericError(status = 200) {
  return Response.json({ ok: true }, { status });
}

function constantTimeMatch(left: string | null, right: string) {
  if (!left) return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function validChatId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function sensitiveMessage(text: string) {
  const digits = text.replace(/[^0-9]/g, "");
  const uzbekPhone = /\b(?:\+?998[ .()-]?)?(?:20|33|50|55|61|62|65|66|67|69|70|71|72|73|74|75|76|77|78|79|88|90|91|93|94|95|97|98|99)[ .()-]?\d{3}[ .()-]?\d{2}[ .()-]?\d{2}\b/;
  return digits.length >= 13 || uzbekPhone.test(text) || /\b(?:cvv|cvc|pin|sms kod|one[- ]time code|password|parol)\b/i.test(text);
}

async function telegramSend(token: string, body: Record<string, unknown>) {
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  if (!response.ok) return false;
  const result = await response.json().catch(() => null) as { ok?: boolean } | null;
  return result?.ok === true;
}

function privateLine(value: unknown, maxLength = 96) {
  return typeof value === "string" ? value.replace(/[\r\n\u0000-\u001f]/g, " ").slice(0, maxLength) : "";
}

export async function POST(request: Request) {
  const token = process.env.TELEGRAM_PREMIUM_BOT_TOKEN;
  const webhookSecret = process.env.TELEGRAM_PREMIUM_WEBHOOK_SECRET;
  const adminChatId = process.env.TELEGRAM_PREMIUM_ADMIN_CHAT_ID;
  if (!token || !/^\d+:[A-Za-z0-9_-]{20,}$/.test(token) || !webhookSecret || !/^[A-Za-z0-9_-]{24,256}$/.test(webhookSecret)) {
    return genericError();
  }
  if (!constantTimeMatch(request.headers.get("x-telegram-bot-api-secret-token"), webhookSecret)) {
    return genericError(401);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 64_000) return genericError(413);
  const raw = await request.text();
  if (raw.length > 64_000) return genericError(413);

  let update: TelegramUpdate;
  try {
    update = JSON.parse(raw) as TelegramUpdate;
  } catch {
    return genericError(400);
  }
  if (!update || typeof update !== "object") return genericError(400);
  const updateId = update.update_id;
  if (typeof updateId === "number" && Number.isSafeInteger(updateId)) {
    const now = Date.now();
    for (const [id, expires] of recentUpdates) if (expires < now) recentUpdates.delete(id);
    if (recentUpdates.has(updateId)) return genericError();
    if (recentUpdates.size >= 2_000) recentUpdates.delete(recentUpdates.keys().next().value!);
    recentUpdates.set(updateId, now + 5 * 60_000);
  }

  const message = update.message;
  const chatId = message?.chat?.id;
  if (!message || message.chat?.type !== "private" || !validChatId(chatId) || message.from?.is_bot === true) {
    return genericError();
  }

  const text = typeof message.text === "string" ? message.text.trim() : "";
  const parsedAdminId = adminChatId && /^\d{1,20}$/.test(adminChatId) ? Number(adminChatId) : null;
  const adminId = parsedAdminId !== null && Number.isSafeInteger(parsedAdminId) && parsedAdminId > 0 ? parsedAdminId : null;

  if (adminId === chatId) {
    const match = text.match(/^\/reply\s+(\d{1,20})\s+([\s\S]{1,1000})$/i);
    if (match) {
      const targetChatId = Number(match[1]);
      const replyText = match[2].trim();
      const sent = Number.isSafeInteger(targetChatId) && targetChatId > 0 && replyText.length > 0
        ? await telegramSend(token, { chat_id: targetChatId, text: replyText })
        : false;
      if (!sent) await telegramSend(token, { chat_id: chatId, text: "Javob yuborilmadi. /reply <chat_id> <xabar> shaklida yozing." });
      else await telegramSend(token, { chat_id: chatId, text: "Javob yuborildi." });
    } else if (text) {
      await telegramSend(token, { chat_id: chatId, text: "Murojaatga javob berish: /reply <chat_id> <xabar>" });
    }
    return genericError();
  }

  if (!text && message.contact) {
    await telegramSend(token, {
      chat_id: chatId,
      text: "Telefon raqamingizni yubormang. Premium savolingizni matn bilan yozing.",
    });
    return genericError();
  }

  const start = text.match(/^\/start(?:@[a-z0-9_]+)?(?:\s+(\S+))?/i);
  if (start) {
    const payload = start[1] ?? "";
    if (!/^premium(?:_(?:uz|ru|en))?$/.test(payload)) {
      await telegramSend(token, { chat_id: chatId, text: "Bu bot faqat TabrikUz Premium bo‘yicha murojaatlar uchun." });
      return genericError();
    }
    await telegramSend(token, {
      chat_id: chatId,
      text: "TabrikUz Premium bir martalik 10 000 so‘m. Savolingizni matn bilan yuboring, murojaatni kattalar boshqaradigan TabrikUz yordam chatiga yetkazamiz. Bu bot to‘lov qabul qilmaydi. Karta raqami, CVV/PIN, SMS-kod, parol yoki telefon raqamingizni yubormang. Voyaga yetmagan bo‘lsangiz, xaridni ota-ona yoki vasiy bilan kelishing.",
    });
    return genericError();
  }

  if (!text || text.startsWith("/")) {
    await telegramSend(token, { chat_id: chatId, text: "Premium bo‘yicha savolingizni oddiy matn bilan yozing. Karta va maxfiy ma’lumotlarni yubormang." });
    return genericError();
  }
  if (text.length > maxMessageLength) {
    await telegramSend(token, { chat_id: chatId, text: "Xabar 1000 belgidan oshmasin." });
    return genericError();
  }
  if (sensitiveMessage(text)) {
    await telegramSend(token, { chat_id: chatId, text: "Karta raqami, CVV/PIN, SMS-kod, parol yoki telefon raqamingizni yubormang. Bunday ma’lumotli xabar uzatilmaydi." });
    return genericError();
  }
  if (!adminId) {
    await telegramSend(token, { chat_id: chatId, text: "Yordam chati hozircha sozlanmagan. Keyinroq urinib ko‘ring." });
    return genericError();
  }

  const username = privateLine(message.from?.username ? `@${message.from.username}` : "@username yo‘q");
  const name = privateLine(message.from?.first_name ?? "Foydalanuvchi");
  const notification = `TabrikUz Premium murojaati\nTelegram chat ID: ${chatId}\nIsm: ${name}\nUsername: ${username}\n\n${text}`;
  const sent = await telegramSend(token, { chat_id: adminId, text: notification });
  if (sent) {
    await telegramSend(token, { chat_id: chatId, text: "Murojaatingiz yuborildi. Javobni shu bot orqali olasiz. To‘lovni bu bot qabul qilmaydi." });
  } else {
    await telegramSend(token, { chat_id: chatId, text: "Murojaatni hozir yetkaza olmadik. Keyinroq qayta urinib ko‘ring." });
  }
  return genericError();
}
