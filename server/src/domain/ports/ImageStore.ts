import type { Result } from "../shared/Result.js";

/** Portti: kuvien tunnistus, käsittely ja tallennus levylle (B2, B7, B8, B11). */
export interface ImageStore {
  /** Tyyppi tiedoston sisällöstä, tai `null`, jos se ei ole sallittu (B2). */
  detectType(bytes: Uint8Array): Promise<"jpeg" | "png" | "webp" | null>;
  /**
   * Poistaa piilotiedot, kääntää, pienentää ja tallentaa WebP:nä (B8). `fileName` on kansion kanssa,
   * esim. `blogi/uusi-mersu.webp`. Hylkää koodilla `IMAGE_UNREADABLE` tai `IMAGE_SAVE_FAILED`.
   */
  store(fileName: string, bytes: Uint8Array): Promise<Result<{ width: number; height: number }>>;
  /** Poistaa tiedoston. Heittää poikkeuksen, jos poisto epäonnistuu (006 O8). */
  delete(fileName: string): Promise<void>;
}
