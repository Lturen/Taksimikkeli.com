import type { ServiceOffering } from "../../domain/services/ServiceOffering.js";
import type { Language } from "../../domain/shared/Language.js";
import type { LocalizedText, LocalizedValue } from "../../domain/shared/LocalizedText.js";
import { toImageView, type ImageView } from "../shared/images.js";

/** Palvelu hallinnassa. */
export interface ServiceView {
  id: string;
  slug: string;
  title: LocalizedText;
  description: LocalizedText;
  image: ImageView<LocalizedText> | null;
  visible: boolean;
  position: number;
  createdAt: Date;
  editedAt: Date | null;
}

/** Palvelu sivustolla sivun kielellä (P1). */
export interface PublicServiceView {
  slug: string;
  title: LocalizedValue;
  description: LocalizedValue;
  image: ImageView<LocalizedValue> | null;
  updatedAt: Date;
}

/** Muuttaa palvelun hallinnan näkymäksi. */
export function toServiceView(service: ServiceOffering): ServiceView {
  const { id, slug, title, description, visible, position, createdAt, editedAt } = service;
  const image = toImageView(service.image, service.imageAlt);
  return { id, slug, title, description, image, visible, position, createdAt, editedAt };
}

/** Muuttaa palvelun sivuston näkymäksi. */
export function toPublicServiceView(service: ServiceOffering, lang: Language): PublicServiceView {
  return {
    slug: service.slug,
    title: service.title.inLanguage(lang),
    description: service.description.inLanguage(lang),
    image: toImageView(service.image, service.imageAlt?.inLanguage(lang) ?? null),
    updatedAt: lastChangedAt(service),
  };
}

/** Milloin palvelun sisältö muuttui viimeksi (sivukartta ja sivun tiedot). */
export function lastChangedAt(service: ServiceOffering): Date {
  return service.editedAt ?? service.createdAt;
}
