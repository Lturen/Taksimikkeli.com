import type { RefreshToken } from "../auth/RefreshToken.js";

/** Portti: refresh-tokenien tallennus (J5). Speksi 002 lisää haun ja päivityksen. */
export interface RefreshTokenRepository {
  /** Uuden tokenin tunniste (UUID, A108). */
  nextId(): string;
  add(token: RefreshToken): Promise<void>;
}
