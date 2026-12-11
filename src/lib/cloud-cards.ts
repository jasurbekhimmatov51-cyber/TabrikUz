import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { templates } from "@/lib/catalog";
import { isLocale, optionalText, readJsonObject, type SupportedLocale } from "@/lib/request-validation";

export const mediaBucket = "greeting-media";
export const maxMediaBytes = 4_000_000;
const maxBodyBytes = 4_020_000;
const maxScheduledDays = 366;

export type MediaField = "photo" | "music" | "voice";
type Activity = "cake" | "game";
type MediaUpload = { bytes: Buffer; contentType: string; extension: string; field: MediaField };
type GreetingInput = {
  locale: SupportedLocale;
  templateId: string;
  recipient: string;
  sender: string;
  message: string;
  opensAt: string | null;
  collaborative: boolean;
  activity: Activity | null;
  media: MediaUpload[];
};

export type OpenCloudCard = {
  locale: SupportedLocale;
  templateId: string;
  recipient: string;
  sender: string;
  message: string;
  opensAt: string | null;
  activity: Activity | null;
  contributions: { sender: string; message: string; createdAt: string }[];
  photoUrl?: string;
  musicUrl?: string;
  voiceUrl?: string;
  mediaUnavailable?: boolean;
};

export type CloudCardView =
  | { state: "locked"; opensAt: string; locale: SupportedLocale; serverTime: string }
  | { state: "open"; card: OpenCloudCard };

export function cardResponse(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
}

export function cardError(error: string, status: number) {
  return cardResponse({ error }, status);
}

export function createCardTokens(collaborative: boolean) {
  return {
    id: randomBytes(16).toString("base64url"),
    inviteToken: collaborative ? randomBytes(32).toString("base64url") : undefined,
  };
}

export function isCardId(value: string) {
  return /^[A-Za-z0-9_-]{22}$/.test(value);
}

export function isInviteToken(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export function inviteHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function openingTime(value: unknown): string | null | false {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) return false;
  const time = Date.parse(value);
  const now = Date.now();
  if (!Number.isFinite(time) || time <= now || time > now + maxScheduledDays * 86_400_000) return false;
  return new Date(time).toISOString();
}

function sniffMedia(bytes: Buffer, field: MediaField, claimedMime: string) {
  const ascii = (start: number, end: number) => bytes.toString("ascii", start, end);
  if (field === "photo") {
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return ["image/jpeg", "jpg"];
    if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return ["image/png", "png"];
    if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return ["image/webp", "webp"];
    return null;
  }
  if (ascii(0, 3) === "ID3" || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0 && claimedMime === "audio/mpeg")) {
    return ["audio/mpeg", "mp3"];
  }
  if (ascii(4, 8) === "ftyp" && ["audio/mp4", "audio/x-m4a", "audio/m4a"].includes(claimedMime)) return ["audio/mp4", "m4a"];
  if (ascii(0, 4) === "OggS" && claimedMime === "audio/ogg") return ["audio/ogg", "ogg"];
  if (bytes.subarray(0, 4).equals(Buffer.from("1a45dfa3", "hex")) && claimedMime === "audio/webm") return ["audio/webm", "webm"];
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") return ["audio/wav", "wav"];
  if (bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0 && claimedMime === "audio/aac") return ["audio/aac", "aac"];
  return null;
}

async function readMedia(form: FormData): Promise<MediaUpload[] | null> {
  const media: MediaUpload[] = [];
  let total = 0;
  for (const field of ["photo", "music", "voice"] as const) {
    const values = form.getAll(field);
    if (values.length === 0) continue;
    const [file] = values;
    if (values.length !== 1 || !(file instanceof File) || file.size < 12) return null;
    const fieldLimit = field === "music" ? 3_000_000 : 2_000_000;
    total += file.size;
    if (file.size > fieldLimit || total > maxMediaBytes) return null;
    const bytes = Buffer.from(await file.arrayBuffer());
    const mime = sniffMedia(bytes, field, file.type.toLowerCase().split(";")[0]);
    if (!mime) return null;
    const [contentType, extension] = mime;
    media.push({ bytes, contentType, extension, field });
  }
  return media;
}

export async function readGreetingInput(request: Request, availableTemplates: typeof templates = templates): Promise<GreetingInput | null> {
  const content = request.headers.get("content-type")?.toLowerCase();
  let raw: Record<string, unknown> | null;
  let media: MediaUpload[] = [];
  if (content?.startsWith("multipart/form-data;")) {
    const length = Number(request.headers.get("content-length"));
    if (!Number.isSafeInteger(length) || length < 1 || length > maxBodyBytes) return null;
    try {
      const form = await request.formData();
      const data = form.get("data");
      if (typeof data !== "string" || data.length > 9000) return null;
      const parsed: unknown = JSON.parse(data);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      raw = parsed as Record<string, unknown>;
      const attachments = await readMedia(form);
      if (!attachments) return null;
      media = attachments;
    } catch {
      return null;
    }
  } else {
    raw = await readJsonObject(request);
  }
  if (!raw || !isLocale(raw.locale) || typeof raw.templateId !== "string") return null;
  if (!availableTemplates.some((template) => template.id === raw.templateId)) return null;
  const recipient = optionalText(raw.recipient, 80);
  const sender = optionalText(raw.sender, 80);
  const message = optionalText(raw.message, 1800);
  const opensAt = openingTime(raw.opensAt);
  const activity = raw.activity ?? null;
  if (recipient === null || sender === null || !message || opensAt === false) return null;
  if (activity !== null && activity !== "cake" && activity !== "game") return null;
  if (raw.collaborative !== undefined && typeof raw.collaborative !== "boolean") return null;

  return {
    locale: raw.locale, templateId: raw.templateId, recipient, sender, message, opensAt,
    collaborative: raw.collaborative === true, activity, media,
  };
}
