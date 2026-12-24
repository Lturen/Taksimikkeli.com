import type { ServiceOffering } from "../services/ServiceOffering.js";
import type { Result } from "../shared/Result.js";

/**
 * Portti: palveluiden tallennus. Haut otsikolla, tunnuksella ja kuvan nimellä sekä
 * `listInOrderForUpdate` varaavat palveluiden nimet ja järjestyksen transaktion loppuun asti.
 * Jotta lukitukset eivät jää ristiin, ne kutsutaan ennen metodia `findByIdForUpdate`.
 */
export interface ServiceOfferingRepository {
  /** Uuden palvelun tunniste (UUID, A108). */
  nextId(): string;
  /** Hakee palvelun muutettavaksi ja varaa rivin transaktion loppuun asti. */
  findByIdForUpdate(id: string): Promise<ServiceOffering | null>;
  findBySlug(slug: string): Promise<ServiceOffering | null>;
  /** Palvelu suomenkielisellä otsikolla kirjainkoosta välittämättä, myös piilotettu (P4). */
  findByFinnishTitle(title: string): Promise<ServiceOffering | null>;
  /** Kaikki palvelut järjestyksessä, myös piilotetut (P3). */
  listInOrder(): Promise<ServiceOffering[]>;
  /** Sama lista järjestyksen muuttamista varten: rivit varataan. */
  listInOrderForUpdate(): Promise<ServiceOffering[]>;
  listSlugsStartingWith(prefix: string): Promise<string[]>;
  isImageFileNameTaken(fileName: string): Promise<boolean>;
  /** Hylkää otsikon, joka on jo käytössä (P4). */
  add(service: ServiceOffering): Promise<Result<void>>;
  save(service: ServiceOffering): Promise<Result<void>>;
  delete(id: string): Promise<void>;
}
