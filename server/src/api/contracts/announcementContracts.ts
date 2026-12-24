import { z } from "zod";
import type { AnnouncementView } from "../../application/announcements/AnnouncementView.js";
import type { FrontPageView } from "../../application/site/GetFrontPage.js";
import { formatDateTime, instantSchema } from "./dateTime.js";
import { localizedTextSchema, toLocalizedText } from "./localizedContracts.js";
import { toPublicServiceResponse } from "./serviceContracts.js";

const visibleUntil = instantSchema.nullish().transform((value) => value ?? null);

/** POST /api/announcements. Puuttuva `visibleFrom` on nykyhetki (008 O1). */
export const createAnnouncementSchema = z.object({
  title: localizedTextSchema,
  content: localizedTextSchema,
  visibleFrom: instantSchema.nullish().transform((value) => value ?? null),
  visibleUntil,
});

/** PUT /api/announcements/{id} */
export const updateAnnouncementSchema = createAnnouncementSchema.extend({
  visibleFrom: instantSchema,
});

/** Announcement (rajapinta.md). */
export function toAnnouncementResponse(view: AnnouncementView, timeZone: string) {
  return {
    id: view.id,
    title: toLocalizedText(view.title),
    content: toLocalizedText(view.content),
    visibleFrom: formatDateTime(view.visibleFrom, timeZone),
    visibleUntil: view.visibleUntil && formatDateTime(view.visibleUntil, timeZone),
    status: view.status,
    authorName: view.authorName,
    createdAt: formatDateTime(view.createdAt, timeZone),
    editedAt: view.editedAt && formatDateTime(view.editedAt, timeZone),
  };
}

/** GET /api/site/home */
export function toFrontPageResponse(page: FrontPageView, timeZone: string) {
  return { ...page, services: page.services.map((s) => toPublicServiceResponse(s, timeZone)) };
}
