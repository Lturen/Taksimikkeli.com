import type { Note } from "../notes/Note.js";
import type { Result } from "../shared/Result.js";

/** Muistiinpanojen rajaus (011 O9). Päivät on muutettu hetkiksi portilla `LocalTime`. */
export interface NoteFilter {
  vehicleId?: string;
  /** Luontihetki välillä `[createdFrom, createdBefore)` tai liitetty päivä välillä `[from, to]`. */
  period?: { createdFrom: Date; createdBefore: Date; from: string; to: string };
}

/** Portti: muistiinpanojen tallennus. Listat ovat uusin ensin. */
export interface NoteRepository {
  /** Uuden muistiinpanon tunniste (UUID, A108). */
  nextId(): string;
  /** Hakee muistiinpanon muutettavaksi ja varaa rivin transaktion loppuun asti. */
  findByIdForUpdate(id: string): Promise<Note | null>;
  /** Yksi sivu ja kaikkien rajaukseen osuvien määrä. Ensimmäinen sivu on 1. */
  listPage(
    filter: NoteFilter,
    page: { page: number; pageSize: number },
  ): Promise<{ items: Note[]; total: number }>;
  listForVehicles(ids: readonly string[]): Promise<Note[]>;
  listForShifts(ids: readonly string[]): Promise<Note[]>;
  /** Päiville `from`–`to` liitetyt, molemmat päät mukaan lukien. */
  listForDates(from: string, to: string): Promise<Note[]>;
  /** Irrottaa muistiinpanot vuorosta, joka poistetaan (M7). */
  detachShift(shiftId: string): Promise<void>;
  add(note: Note): Promise<Result<void>>;
  save(note: Note): Promise<Result<void>>;
  delete(id: string): Promise<void>;
}
