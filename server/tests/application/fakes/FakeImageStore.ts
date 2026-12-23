import type { ImageStore } from "../../../src/domain/ports/ImageStore.js";
import { fail, ok, type Result } from "../../../src/domain/shared/Result.js";
import { ruleViolation } from "../../../src/domain/shared/RuleViolation.js";

/** Kuva testeihin: tyyppi luetaan sisällön alusta, esim. `imageBytes("jpeg")`. */
export function imageBytes(type: "jpeg" | "png" | "webp" | "gif", size = 100): Uint8Array {
  const bytes = new Uint8Array(size);
  bytes.set(new TextEncoder().encode(type));
  return bytes;
}

/** Kuvavarasto muistissa. Oikea kuvankäsittely testataan API-tasolla (006 A16, A21). */
export class FakeImageStore implements ImageStore {
  readonly files = new Set<string>();
  /** Seuraavien tallennusten hylkäys (006 H12, H15). */
  storeError: "IMAGE_SAVE_FAILED" | "IMAGE_UNREADABLE" | null = null;
  /** Poisto epäonnistuu (006 O8). */
  deleteFails = false;

  async detectType(bytes: Uint8Array): Promise<"jpeg" | "png" | "webp" | null> {
    const start = new TextDecoder().decode(bytes.slice(0, 4));
    if (start === "jpeg") return "jpeg";
    if (start.startsWith("png")) return "png";
    return start === "webp" ? "webp" : null;
  }

  async store(fileName: string): Promise<Result<{ width: number; height: number }>> {
    if (this.storeError) return fail(ruleViolation(this.storeError, "Testin virhe"));
    if (this.files.has(fileName)) throw new Error(`Tiedosto on jo olemassa: ${fileName}`);
    this.files.add(fileName);
    return ok({ width: 1600, height: 1200 });
  }

  async delete(fileName: string): Promise<void> {
    if (this.deleteFails) throw new Error("Levy on vain luettavissa");
    this.files.delete(fileName);
  }

  names(): string[] {
    return [...this.files].sort();
  }
}
