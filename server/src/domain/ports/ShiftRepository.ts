import type { Result } from "../shared/Result.js";
import type { TimeRange } from "../shared/TimeRange.js";
import type { Shift } from "../shifts/Shift.js";

/** Portti: vuorojen tallennus. Listat ovat alkamisajan mukaan. */
export interface ShiftRepository {
  /** Uuden vuoron tunniste (UUID, A108). */
  nextId(): string;
  /** Hakee vuoron muutettavaksi ja varaa rivin transaktion loppuun asti. */
  findByIdForUpdate(id: string): Promise<Shift | null>;
  /** Vuorot tunnisteilla, esim. muistiinpanojen liitokset (011). */
  listByIds(ids: readonly string[]): Promise<Shift[]>;
  /** Auton vuorot, jotka leikkaavat aikaväliä (V2, V8). `exceptId` on muokattava vuoro itse. */
  findOverlappingForVehicle(
    vehicleId: string,
    range: TimeRange,
    exceptId?: string,
  ): Promise<Shift[]>;
  /** Kuljettajan vuorot, jotka leikkaavat aikaväliä (V3, V8). */
  findOverlappingForDriver(driverId: string, range: TimeRange, exceptId?: string): Promise<Shift[]>;
  /** Kaikki aikaväliä leikkaavat vuorot (005 A12). */
  listOverlapping(range: TimeRange): Promise<Shift[]>;
  /** Vuorot, jotka ovat nyt kesken (005 A15). */
  listOngoing(now: Date): Promise<Shift[]>;
  /** Auton vuorot, jotka eivät ole päättyneet (C5). */
  listNotEndedForVehicle(vehicleId: string, now: Date): Promise<Shift[]>;
  /**
   * Lisää vuoron. Hylkää koodilla `VEHICLE_ON_SHIFT` tai `DRIVER_ON_SHIFT`, jos tietokannan
   * suoja löytää päällekkäisyyden (V2, V3). Sen jälkeen transaktiossa ei saa tehdä muuta.
   */
  add(shift: Shift): Promise<Result<void>>;
  /** Tallentaa muutokset. Hylkää kuten `add`. */
  save(shift: Shift): Promise<Result<void>>;
  delete(id: string): Promise<void>;
  /** Poistaa kuljettajan vuorot, jotka eivät ole alkaneet (K8). */
  deleteUpcomingForDriver(driverId: string, now: Date): Promise<void>;
}
