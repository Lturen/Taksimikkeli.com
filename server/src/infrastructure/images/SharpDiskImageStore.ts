import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";
import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";

/** Kansio ja muunnoksen asetukset (UPLOADS_DIR, IMAGE_MAX_WIDTH_PX, IMAGE_WEBP_QUALITY). */
export interface ImageStoreOptions {
  uploadsDir: string;
  maxWidthPx: number;
  webpQuality: number;
}

/** Kuvat levyllä WebP-muodossa. Alkuperäistä tiedostoa ei tallenneta (B8). */
export class SharpDiskImageStore implements ImageStore {
  constructor(
    private readonly options: ImageStoreOptions,
    private readonly logger: Logger,
  ) {}

  /**
   * Tyyppi tiedoston ensimmäisistä tavuista. Kuvaa ei avata vielä, joten muut muodot (esim. SVG)
   * eivät koskaan päädy sharpin käsiteltäviksi, ja rikkinäinen JPEG tunnistetaan silti JPEG:ksi.
   */
  async detectType(bytes: Uint8Array): Promise<"jpeg" | "png" | "webp" | null> {
    const start = Buffer.from(bytes.subarray(0, 12)).toString("latin1");
    if (start.startsWith("\xff\xd8\xff")) return "jpeg";
    if (start.startsWith("\x89PNG\r\n\x1a\n")) return "png";
    return start.startsWith("RIFF") && start.endsWith("WEBP") ? "webp" : null;
  }

  async store(
    fileName: string,
    bytes: Uint8Array,
  ): Promise<Result<{ width: number; height: number }>> {
    let image;
    try {
      // sharp jättää piilotiedot pois, ellei niitä erikseen pyydetä mukaan (B8).
      image = await sharp(bytes)
        .autoOrient()
        .resize({ width: this.options.maxWidthPx, withoutEnlargement: true })
        .webp({ quality: this.options.webpQuality })
        .toBuffer({ resolveWithObject: true });
    } catch {
      return fail(ruleViolation("IMAGE_UNREADABLE", "Kuvaa ei voi käsitellä."));
    }

    const path = this.pathOf(fileName);
    try {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, image.data);
    } catch (error) {
      this.logger.error("Kuvan tallennus epäonnistui", {
        fileName,
        message: error instanceof Error ? error.message : "",
      });
      await rm(path, { force: true }).catch(() => undefined); // osittain kirjoitettu tiedosto
      return fail(ruleViolation("IMAGE_SAVE_FAILED", "Kuvan tallennus epäonnistui."));
    }
    return ok({ width: image.info.width, height: image.info.height });
  }

  async delete(fileName: string): Promise<void> {
    await rm(this.pathOf(fileName), { force: true });
  }

  private pathOf(fileName: string): string {
    return join(this.options.uploadsDir, fileName);
  }
}
