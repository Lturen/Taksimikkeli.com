import type { Result } from "../shared/Result.js";
import type { Vehicle } from "../vehicles/Vehicle.js";

/** Portti: autojen tallennus. */
export interface VehicleRepository {
  /** Uuden auton tunniste (UUID, A108). */
  nextId(): string;
  /** Hakee auton, myös poistetun, ja varaa rivin transaktion loppuun asti. */
  findByIdForUpdate(id: string): Promise<Vehicle | null>;
  /** Haku siistityllä numerolla autoista, joita ei ole poistettu (C3, A45). */
  findActiveByRegistrationNumber(registrationNumber: string): Promise<Vehicle | null>;
  findActiveByTaxiNumber(taxiNumber: string): Promise<Vehicle | null>;
  /** Autot tunnisteilla, myös poistetut, joiden nimi näkyy vanhoissa vuoroissa (C5). */
  listByIds(ids: readonly string[]): Promise<Vehicle[]>;
  /** Kaikki autot ilman poistettuja (004 O4). */
  listActive(): Promise<Vehicle[]>;
  /** Onko yhtään autoa, poistetut mukaan lukien (004 O1). */
  existsAny(): Promise<boolean>;
  /**
   * Onko kuvan tiedostonimi jo jollakin autolla (B11). Varaa nimien valinnan transaktion loppuun,
   * joten samanaikainen pyyntö ei voi valita samaa nimeä.
   */
  isImageFileNameTaken(fileName: string): Promise<boolean>;
  /**
   * Lisää auton. Hylkää koodilla `REGISTRATION_NUMBER_TAKEN` tai `TAXI_NUMBER_TAKEN`, jos
   * rinnakkainen pyyntö ehti ensin (004 H7). Sen jälkeen transaktiossa ei saa tehdä muuta.
   */
  add(vehicle: Vehicle): Promise<Result<void>>;
  /** Tallentaa muutokset. Hylkää kuten `add`. */
  save(vehicle: Vehicle): Promise<Result<void>>;
}
