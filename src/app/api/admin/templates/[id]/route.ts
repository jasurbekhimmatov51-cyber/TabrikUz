import { adminFailure, adminJson, requireAdmin } from "@/lib/admin-api";
import { templates } from "@/lib/catalog";

export const runtime = "nodejs";
const allowedCategories = new Set(["birthday", "wedding", "holiday", "gratitude"]);
const bucketName = "site-templates";

function parseImage(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size < 12 || value.size > 5_000_000) return null;
  const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[value.type.toLowerCase() as "image/jpeg" | "image/png" | "image/webp"];
  return extension ? { file: value, extension } : null;
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await requireAdmin(request, true);
  if ("error" in context) return context.error;
  const { id } = await params;
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id)) return adminJson({ error: "invalid_template" }, 400);
  const length = Number(request.headers.get("content-length"));
  if (length > 5_200_000) return adminJson({ error: "invalid_upload" }, 413);
  let uploadedPath: string | null = null;
  try {
    const [form, existingResult] = await Promise.all([
      request.formData(),
      context.service.from("admin_templates").select("id,name_uz,category,image_url,image_path,premium,active").eq("id", id).maybeSingle(),
    ]);
    if (existingResult.error) return adminFailure(existingResult.error);
    const existing = existingResult.data;
    const original = templates.find((item) => item.id === id);
    if (!existing && !original) return adminJson({ error: "template_not_found" }, 404);

    const rawName = form.get("name");
    const rawCategory = form.get("category");
    const rawPremium = form.get("premium");
    const rawActive = form.get("active");
    const name = typeof rawName === "string" ? rawName.trim() : (existing?.name_uz ?? original!.title.uz);
    const category = typeof rawCategory === "string" ? rawCategory : (existing?.category ?? original!.category);
    const premium = typeof rawPremium === "string" ? rawPremium === "true" : (existing?.premium ?? Boolean(original?.premium));
    const active = typeof rawActive === "string" ? rawActive === "true" : (existing?.active ?? true);
    if (name.length < 2 || name.length > 80 || !allowedCategories.has(category) ||
      (rawPremium !== null && rawPremium !== "true" && rawPremium !== "false") ||
      (rawActive !== null && rawActive !== "true" && rawActive !== "false")) return adminJson({ error: "invalid_template" }, 400);

    let imageUrl = existing?.image_url ?? original?.image ?? null;
    let imagePath = existing?.image_path ?? null;
    const nextImage = parseImage(form.get("image"));
    if (form.get("image") !== null && !nextImage) return adminJson({ error: "invalid_image" }, 400);
    if (nextImage) {
      uploadedPath = `custom/${id}-${Date.now()}.${nextImage.extension}`;
      const storage = context.service.storage.from(bucketName);
      const upload = await storage.upload(uploadedPath, nextImage.file, { contentType: nextImage.file.type, upsert: false });
      if (upload.error) return adminJson({ error: "image_upload_failed" }, 502);
      imageUrl = storage.getPublicUrl(uploadedPath).data.publicUrl;
      imagePath = uploadedPath;
    }

    const { data, error } = await context.service.from("admin_templates").upsert({
      id, name_uz: name, category, image_url: imageUrl, image_path: imagePath, premium, active, updated_at: new Date().toISOString(),
    }).select("id,name_uz,category,image_url,premium,active,created_at,updated_at").single();
    if (error) {
      if (uploadedPath) await context.service.storage.from(bucketName).remove([uploadedPath]);
      return adminFailure(error);
    }
    if (uploadedPath && existing?.image_path) await context.service.storage.from(bucketName).remove([existing.image_path]);
    return adminJson({ template: data });
  } catch (error) {
    if (uploadedPath) await context.service.storage.from(bucketName).remove([uploadedPath]).catch(() => undefined);
    return adminFailure(error);
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await requireAdmin(request, true);
  if ("error" in context) return context.error;
  const { id } = await params;
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id)) return adminJson({ error: "invalid_template" }, 400);
  try {
    const { data: existing, error: lookupError } = await context.service.from("admin_templates")
      .select("id,image_path").eq("id", id).maybeSingle();
    if (lookupError) return adminFailure(lookupError);
    const original = templates.find((item) => item.id === id);
    if (!existing && !original) return adminJson({ error: "template_not_found" }, 404);
    if (original) {
      const { error } = await context.service.from("admin_templates").upsert({
        id, name_uz: original.title.uz, category: original.category, image_url: original.image, premium: Boolean(original.premium), active: false,
      });
      if (error) return adminFailure(error);
      return adminJson({ ok: true, active: false });
    }
    const { error } = await context.service.from("admin_templates").delete().eq("id", id);
    if (error) return adminFailure(error);
    if (existing?.image_path) await context.service.storage.from(bucketName).remove([existing.image_path]);
    return adminJson({ ok: true, deleted: true });
  } catch (error) { return adminFailure(error); }
}
