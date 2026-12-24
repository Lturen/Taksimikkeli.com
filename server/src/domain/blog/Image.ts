import { fail, ok, type Result } from "../shared/Result.js";
import { ruleViolation } from "../shared/RuleViolation.js";

/** Sallitut kuvatyypit (B2). */
export type ImageType = "jpeg" | "png" | "webp";

/** Kansio, johon kuva kuuluu (B11). */
export type ImageFolder = "blogi" | "palvelut";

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

/** Tiedostonimi sivun osoitetunnuksesta. Ensimmäisessä kuvassa ei ole numeroa (B11). */
export function imageFileName(folder: ImageFolder, slug: string, number: number): string {
  return `${folder}/${slug}${number === 1 ? "" : `-${number}`}.webp`;
}

/**
 * Seuraava numero, kun sivun kuvaksi tulee `fileName` (A112). Luetaan nimestä, koska use case on
 * voinut ohittaa numeroita, jotka ovat toisen sivun kuvilla.
 */
export function numberAfter(fileName: string, slug: string): number {
  const end = fileName.slice(fileName.indexOf("/") + 1).slice(slug.length);
  const number = /^-(\d+)\.webp$/.exec(end)?.[1];
  return number === undefined ? 2 : Number(number) + 1;
}
