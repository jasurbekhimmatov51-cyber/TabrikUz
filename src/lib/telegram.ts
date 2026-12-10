import { createHmac, timingSafeEqual } from "node:crypto";

const maxAgeSeconds = 60 * 60;
const clockSkewSeconds = 60;

export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  now = Math.floor(Date.now() / 1000),
) {
  if (!initData || initData.length > 8192) return false;

  const params = new URLSearchParams(initData);
  const fields = [...params];
  if (new Set(params.keys()).size !== fields.length) return false;
  if (fields.some(([key, value]) => !/^[a-z0-9_]+$/.test(key) || value.includes("\n"))) return false;

  const hash = params.get("hash");
  if (!hash || !/^[a-f0-9]{64}$/i.test(hash)) return false;

  const authDate = params.get("auth_date");
  if (!authDate || !/^\d{1,12}$/.test(authDate)) return false;
  const age = now - Number(authDate);
  if (age < -clockSkewSeconds || age > maxAgeSeconds) return false;

  const dataCheckString = fields
    .filter(([key]) => key !== "hash")
    .sort(([first], [second]) => (first < second ? -1 : 1))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secret = createHmac("sha256", "WebAppData").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(dataCheckString).digest();
  return timingSafeEqual(expected, Buffer.from(hash, "hex"));
}
