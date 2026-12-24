import type { Email } from "../shared/Email.js";
import type { Result } from "../shared/Result.js";
import type { User } from "../users/User.js";

/** Portti: käyttäjien tallennus. */
export interface UserRepository {
  /** Uuden käyttäjän tunniste (UUID, A108). */
  nextId(): string;
  findById(id: string): Promise<User | null>;
  /**
   * Hakee käyttäjän muokattavaksi ja varaa rivin transaktion loppuun asti, jotta
   * samanaikaiset muutokset (esim. poisto ja salasanan vaihto) eivät kumoa toisiaan.
   */
  findByIdForUpdate(id: string): Promise<User | null>;
  /** Löytää myös poistetut käyttäjät, koska sähköposti on uniikki kaikkien kesken (K1, A15). */
  findByEmail(email: Email): Promise<User | null>;
  /** Käyttäjät tunnisteilla, myös poistetut, joiden nimi näkyy vanhoissa vuoroissa (K8). */
  listByIds(ids: readonly string[]): Promise<User[]>;
  /** Kaikki käyttäjät ilman poistettuja (003 O4). */
  listActive(): Promise<User[]>;
  /**
   * Lisää käyttäjän. Hylkää koodilla `EMAIL_TAKEN`, jos rinnakkainen pyyntö ehti varata
   * sähköpostin (K1, 003 H14). Hylkäyksen jälkeen transaktiossa ei saa enää tehdä muuta.
   */
  add(user: User): Promise<Result<void>>;
  /** Tallentaa muutokset. Hylkää kuten `add`. */
  save(user: User): Promise<Result<void>>;
}
