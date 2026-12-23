import type { Role } from "../users/Role.js";

/** Access-tokenin tarkistuksen tulos. Rooli ei ole tuloksessa, koska sitä ei lueta tokenista (kielto 8). */
export type AccessTokenCheck =
  { ok: true; userId: string } | { ok: false; reason: "expired" | "invalid" };

/** Portti: access-tokenin allekirjoitus ja tarkistus (J3) sekä refresh-tokenin luonti (J5). */
export interface TokenService {
  /** Tokenissa on käyttäjästä vain tunniste ja rooli (spec 002 A2). */
  createAccessToken(input: { userId: string; role: Role; now: Date; expiresInMinutes: number }): {
    token: string;
    expiresAt: Date;
  };
  /** Tarkistaa allekirjoituksen ja voimassaolon hetkellä `now` (spec 002 O7). */
  verifyAccessToken(token: string, now: Date): AccessTokenCheck;
  /** Satunnainen token ja sen tiiviste. Vain tiiviste tallennetaan (J5). */
  createRefreshToken(): { token: string; tokenHash: string };
  /** Evästeestä tulleen tokenin tiiviste hakua varten. */
  hashRefreshToken(token: string): string;
}
