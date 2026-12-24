import { z } from "zod";
import type { PublicServiceView, ServiceView } from "../../application/services/ServiceView.js";
import { formatDateTime } from "./dateTime.js";
import { localizedTextSchema, toLocalizedText } from "./localizedContracts.js";

/** Lomakkeen `data`: POST /api/services. */
export const createServiceSchema = z.object({
  title: localizedTextSchema,
  description: localizedTextSchema,
  visible: z.boolean(),
  imageAlt: localizedTextSchema.nullish().transform((value) => value ?? null),
});

/** Lomakkeen `data`: PUT /api/services/{id}. */
export const updateServiceSchema = createServiceSchema.extend({
  removeImage: z.boolean().default(false),
});

/** PUT /api/services/order */
export const reorderServicesSchema = z.object({ serviceIds: z.array(z.string()) });

/** Service (rajapinta.md). */
export function toServiceResponse(service: ServiceView, timeZone: string) {
  const { image, createdAt, editedAt } = service;
  return {
    id: service.id,
    slug: service.slug,
    title: toLocalizedText(service.title),
    description: toLocalizedText(service.description),
    image: image && { ...image, alt: image.alt && toLocalizedText(image.alt) },
    visible: service.visible,
    position: service.position,
    createdAt: formatDateTime(createdAt, timeZone),
    editedAt: editedAt && formatDateTime(editedAt, timeZone),
  };
}

/** PublicService (rajapinta.md). */
export function toPublicServiceResponse(service: PublicServiceView, timeZone: string) {
  const { slug, title, description, image, updatedAt } = service;
  return { slug, title, description, image, updatedAt: formatDateTime(updatedAt, timeZone) };
}
