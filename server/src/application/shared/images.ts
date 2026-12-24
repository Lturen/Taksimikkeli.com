import {
  checkImageUpload,
  imageFileName,
  type ImageFolder,
  type StoredImage,
} from "../../domain/blog/Image.js";
import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import { ok, type Result } from "../../domain/shared/Result.js";

/** Kuva näkymässä: osoite sivustolla, mitat ja kuvausteksti. */
export interface ImageView<Alt> {
  url: string;
  width: number;
  height: number;
  alt: Alt | null;
}

/** Muuttaa tallennetun kuvan näkymäksi. */
export function toImageView<Alt>(
  image: StoredImage | null,
  alt: Alt | null,
): ImageView<Alt> | null {
  if (image === null) return null;
  return { url: `/kuvat/${image.fileName}`, width: image.width, height: image.height, alt };
}

/** Tarkistaa lähetetyn kuvan tyypin ja koon ennen kuin mitään tallennetaan (B2). */
export async function checkUpload(
  imageStore: ImageStore,
  bytes: Uint8Array,
  maxBytes: number,
): Promise<Result<void>> {
  return checkImageUpload(
    { type: await imageStore.detectType(bytes), sizeBytes: bytes.length },
    { maxBytes },
  );
}

/** Ensimmäinen vapaa kuvan nimi annetusta numerosta alkaen (B11, A112). */
export async function freeImageFileName(
  repository: { isImageFileNameTaken(fileName: string): Promise<boolean> },
  folder: ImageFolder,
  slug: string,
  firstNumber: number,
): Promise<string> {
  let number = firstNumber;
  while (await repository.isImageFileNameTaken(imageFileName(folder, slug, number))) number += 1;
  return imageFileName(folder, slug, number);
}

/** Tallentaa kuvan annetulla nimellä. */
export type StoreImage = (fileName: string, bytes: Uint8Array) => Promise<Result<StoredImage>>;

/**
 * Ajaa työn, joka voi tallentaa uuden kuvan. Jos työ hylätään tai kaatuu, uusi tiedosto poistetaan,
 * joten levylle ei jää kuvaa ilman sivua (006, Hylkäykset).
 */
export async function withNewImage<T>(
  deps: { imageStore: ImageStore; logger: Logger },
  work: (store: StoreImage) => Promise<Result<T>>,
): Promise<Result<T>> {
  let stored: string | null = null;
  let succeeded = false;
  try {
    const result = await work(async (fileName, bytes) => {
      const size = await deps.imageStore.store(fileName, bytes);
      if (!size.ok) return size;
      stored = fileName;
      return ok({ fileName, ...size.value });
    });
    succeeded = result.ok;
    return result;
  } finally {
    if (!succeeded) await deleteImageFile(deps, stored);
  }
}

/** Poistaa kuvatiedoston. Epäonnistuminen kirjataan lokiin, eikä se peru muutosta (B7, 006 O8). */
export async function deleteImageFile(
  deps: { imageStore: ImageStore; logger: Logger },
  fileName: string | null,
): Promise<void> {
  if (fileName === null) return;
  try {
    await deps.imageStore.delete(fileName);
  } catch (error) {
    deps.logger.error("Kuvatiedoston poisto epäonnistui", {
      fileName,
      message: error instanceof Error ? error.message : "",
    });
  }
}
