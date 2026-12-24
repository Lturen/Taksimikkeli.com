import type { RideOrder } from "../rideOrders/RideOrder.js";
import type { Result } from "../shared/Result.js";

/** Portti: kyytitilausten tallennus. */
export interface RideOrderRepository {
  /** Uuden tilauksen tunniste (UUID, A108). */
  nextId(): string;
  findById(id: string): Promise<RideOrder | null>;
  /**
   * Hakee tilauksen päätöstä varten ja varaa rivin transaktion loppuun asti, joten kahdesta
   * samanaikaisesta päätöksestä jälkimmäinen näkee ensimmäisen (R11, 009 H15).
   */
  findByIdForUpdate(id: string): Promise<RideOrder | null>;
  listAll(): Promise<RideOrder[]>;
  /**
   * IP-osoitteen tilausten luontiajat hetken `since` jälkeen, vanhin ensin (R6). Varaa osoitteen
   * transaktion loppuun asti, joten samanaikaiset tilaukset eivät ohita rajaa.
   */
  listCreatedAtByIpSince(ipAddress: string, since: Date): Promise<Date[]>;
  add(order: RideOrder): Promise<Result<void>>;
  save(order: RideOrder): Promise<Result<void>>;
  /** Poistaa hetkellä `limit` tai aiemmin luodut ja palauttaa niiden määrän (R10). */
  deleteCreatedAtOrBefore(limit: Date): Promise<number>;
}
