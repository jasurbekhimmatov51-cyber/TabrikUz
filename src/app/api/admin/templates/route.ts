import { randomBytes } from "node:crypto";
import { adminFailure, adminJson, requireAdmin } from "@/lib/admin-api";
import { categories, templates } from "@/lib/catalog";

export const runtime = "nodejs";
const allowedCategories = new Set<string>(categories.filter(({ id }) => id !== "all").map(({ id }) => id));
const bucketName = "site-templates";

function imageInfo(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size < 12 || file.size > 5_000_000) return null;
  const types: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  const extension = types[file.type.toLowerCase()];
  return extension ? { file, extension } : null;
}

function validName(value: FormDataEntryValue | null) {
  return typeof value === "string" ? value.trim().slice(0, 80) : "";
}

export async function GET(request: Request) {
  const context = await requireAdmin(request);
  if ("error" in context) return context.error;
  try {
    const { data, error } = await context.service.from("admin_templates")
      .select("id,name_uz,category,image_url,premium,active,created_at,updated_at").order("created_at", { ascending: true });
    if (error) return adminFailure(error);
    const baseIds = new Set(templates.map(({ id }) => id));
    return adminJson({ templates: data ?? [], baseTemplates: templates.map((item) => ({ ...item, isBuiltIn: true })), baseIds: [...baseIds] });
  } catch (error) { return adminFailure(error); }
}

export async function POST(request: Request) {
  const context = await requireAdmin(request, true);
  if ("error" in context) return context.error;
  const length = Number(request.headers.get("content-length"));
  if (!Number.isFinite(length) || length < 1 || length > 5_200_000) return adminJson({ error: "invalid_upload" }, 413);
  let path: string | null = null;
  try {
    const form = await request.formData();
    const name = validName(form.get("name"));
    const category = form.get("category");
    const premium = form.get("premium");
    const image = imageInfo(form.get("image"));
    if (name.length < 2 || typeof category !== "string" || !allowedCategories.has(category) ||
      (premium !== "true" && premium !== "false") || !image) return adminJson({ error: "invalid_template" }, 400);

    const id = `custom-${name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "design"}-${randomBytes(4).toString("hex")}`;
    path = `custom/${id}.${image.extension}`;
    const storage = context.service.storage.from(bucketName);
    const upload = await storage.upload(path, image.file, { contentType: image.file.type, upsert: false });
    if (upload.error) return adminJson({ error: "image_upload_failed" }, 502);
    const imageUrl = storage.getPublicUrl(path).data.publicUrl;
    const { data, error } = await context.service.from("admin_templates").insert({
      id, name_uz: name, category, image_url: imageUrl, image_path: path, premium: premium === "true", active: true,
    }).select("id,name_uz,category,image_url,premium,active,created_at,updated_at").single();
    if (error) {
      await storage.remove([path]);
      return adminFailure(error);
    }
    return adminJson({ template: data }, 201);
  } catch (error) {
    if (path) await context.service.storage.from(bucketName).remove([path]).catch(() => undefined);
    return adminFailure(error);
  }
}
