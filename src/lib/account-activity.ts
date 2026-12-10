import type { SupportedLocale } from "@/lib/request-validation";

const activityEvents = ["card_generated", "image_download", "video_download", "card_shared", "card_saved"] as const;
type ActivityEvent = (typeof activityEvents)[number];

export const isActivityEvent = (event: unknown): event is ActivityEvent =>
  typeof event === "string" && activityEvents.some((allowed) => allowed === event);

export const activityLimit = 50;

export type AccountActivity = {
  id: number;
  event: ActivityEvent;
  category: string | null;
  locale: SupportedLocale | null;
  createdAt: string;
};
