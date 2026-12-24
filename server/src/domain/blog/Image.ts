import { LocalizedText, type LocalizedTextInput } from "../shared/LocalizedText.js";
import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";

/** Sallitut kuvatyypit (B2). */
export type ImageType = "jpeg" | "png" | "webp";

/** Kansio, johon kuva kuuluu (B11). */
export type ImageFolder = "blogi" | "palvelut" | "autot";

/** Tallennettu kuva. `fileName` on kansion kanssa, esim. `blogi/uusi-mersu.webp`. */
export interface StoredImage {
  fileName: string;
  width: number;
  height: number;
}

/** Tarkistaa lähetetyn tiedoston koon ja sisällöstä tunnistetun tyypin (B2). `null` = ei sallittu. */
export function checkImageUpload(
  image: { type: ImageType | null; sizeBytes: number },
  limits: { maxBytes: number },
): Result<void> {
  if (image.sizeBytes > limits.maxBytes) return fail(imageTooLarge(limits.maxBytes));
  if (image.type === null) {
    return fail(
      ruleViolation("IMAGE_TYPE_NOT_ALLOWED", "Kuvan on oltava JPEG-, PNG- tai WebP-tiedosto."),
    );
  }
  return ok(undefined);
}

/** Hylkäys: kuva on liian suuri (B2). */
export function imageTooLarge(maxBytes: number) {
  return ruleViolation("IMAGE_TOO_LARGE", "Kuva on liian suuri.", { max: maxBytes });
}

/** Tiedostonimi sivun osoitetunnuksesta tai auton nimestä. Ensimmäisessä kuvassa ei ole numeroa (B11). */
export function imageFileName(folder: ImageFolder, slug: string, number: number): string {
  return `${folder}/${slug}${number === 1 ? "" : `-${number}`}.webp`;
}

/**
 * Numero tiedostonimen `fileName` jälkeen (A112). Luetaan nimestä, koska use case on
 * voinut ohittaa numeroita, jotka ovat toisen sivun kuvilla.
 */
function numberAfter(fileName: string, slug: string): number {
  const end = fileName.slice(fileName.indexOf("/") + 1).slice(slug.length);
  const number = /^-(\d+)\.webp$/.exec(end)?.[1];
  return number === undefined ? 2 : Number(number) + 1;
}

/** Seuraavan kuvan numero muutoksen jälkeen. Kasvaa vain, kun sivulle tulee uusi kuva (A112). */
export function nextImageNumber(
  current: number,
  previous: StoredImage | null,
  next: StoredImage | null,
  slug: string,
): number {
  if (next === null || next.fileName === previous?.fileName) return current;
  return Math.max(current + 1, numberAfter(next.fileName, slug));
}

/** Tarkistaa kaksikielisen kuvatekstin. Tyhjä teksti on sama kuin ei tekstiä (B9). */
export function validateImageAlt(
  image: StoredImage | null,
  imageAlt: LocalizedTextInput | null,
  maxLength: number,
): Result<LocalizedText | null> {
  if (imageAlt === null || `${imageAlt.fi}${imageAlt.en ?? ""}`.trim() === "") return ok(null);
  if (image === null) {
    return fail(
      ruleViolation("FIELD_INVALID", "Kuvaustekstin voi antaa vain kuvalle.", {
        field: "imageAlt",
        reason: "format",
      }),
    );
  }
  return LocalizedText.create(imageAlt, { field: "imageAlt", maxLength });
}
