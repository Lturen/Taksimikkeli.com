import type { BlogPost } from "../blog/BlogPost.js";
import type { Result } from "../shared/Result.js";

/** Portti: blogipostausten tallennus. Listat ovat uusin ensin. */
export interface BlogPostRepository {
  /** Uuden postauksen tunniste (UUID, A108). */
  nextId(): string;
  /** Hakee postauksen muutettavaksi ja varaa rivin transaktion loppuun asti. */
  findByIdForUpdate(id: string): Promise<BlogPost | null>;
  findBySlug(slug: string): Promise<BlogPost | null>;
  listAll(): Promise<BlogPost[]>;
  /** Yksi sivu ja kaikkien postausten määrä (006 O2). Ensimmäinen sivu on 1. */
  listPage(page: { page: number; pageSize: number }): Promise<{ items: BlogPost[]; total: number }>;
  /**
   * Käytössä olevat osoitetunnukset, jotka alkavat annetulla (B12). Varaa blogin nimet transaktion
   * loppuun asti, joten kaksi samanaikaista julkaisua ei valitse samaa tunnusta.
   */
  listSlugsStartingWith(prefix: string): Promise<string[]>;
  /** Onko tiedostonimi jonkin postauksen kuvalla (B11). Varaa nimet kuten yllä. */
  isImageFileNameTaken(fileName: string): Promise<boolean>;
  add(post: BlogPost): Promise<Result<void>>;
  save(post: BlogPost): Promise<Result<void>>;
  delete(id: string): Promise<void>;
}
