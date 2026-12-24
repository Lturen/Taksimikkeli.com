import type { Announcement } from "../announcements/Announcement.js";
import type { Result } from "../shared/Result.js";

/** Portti: ilmoitusten tallennus. */
export interface AnnouncementRepository {
  /** Uuden ilmoituksen tunniste (UUID, A108). */
  nextId(): string;
  /** Hakee ilmoituksen muutettavaksi ja varaa rivin transaktion loppuun asti. */
  findByIdForUpdate(id: string): Promise<Announcement | null>;
  /** Uusin ensin Näkyy alkaen -ajan mukaan. Sama aika: myöhemmin luotu ensin (008 O3). */
  listNewestFirst(): Promise<Announcement[]>;
  add(announcement: Announcement): Promise<Result<void>>;
  save(announcement: Announcement): Promise<Result<void>>;
  delete(id: string): Promise<void>;
}
