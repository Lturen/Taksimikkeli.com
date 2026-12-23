import type { Password } from "../users/Password.js";

/** Portti: frontin tiivisteen tiivistys bcryptillä ja vertailu (K4). */
export interface PasswordHasher {
  hash(password: Password): Promise<string>;
  /**
   * Vertaa salasanaa tiivisteeseen. Kun tiivistettä ei ole (tuntematon sähköposti),
   * vertailu ajetaan silti yhtä hitaasti ja tulos on `false`, jottei vastausaika
   * paljasta käytössä olevia sähköposteja (J1).
   */
  verify(password: Password, hash: string | null): Promise<boolean>;
}
