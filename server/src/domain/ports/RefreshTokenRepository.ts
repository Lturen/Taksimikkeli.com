import type { RefreshToken } from "../auth/RefreshToken.js";

/** Portti: refresh-tokenien tallennus tiivisteenä (J5). */
export interface RefreshTokenRepository {
  /** Uuden tokenin tunniste (UUID, A108). */
  nextId(): string;
  add(token: RefreshToken): Promise<void>;
  findByHash(tokenHash: string): Promise<RefreshToken | null>;
  /**
   * Tallentaa korvauksen vain, jos tallennettu token ei ole jo korvattu eikä mitätöity.
   * Palauttaa `false`, jos rinnakkainen pyyntö ehti ensin (J6, spec 002 H11).
   */
  replace(token: RefreshToken): Promise<boolean>;
  /** Tallentaa tokenin tilan (mitätöinti, J8). */
  save(token: RefreshToken): Promise<void>;
  /** Mitätöi käyttäjän kaikki mitätöimättömät tokenit (J7, J9). */
  revokeAllForUser(userId: string, now: Date): Promise<void>;
}
