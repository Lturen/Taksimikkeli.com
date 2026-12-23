/** Portti: access-tokenin allekirjoitus (J3) ja satunnaisen refresh-tokenin luonti (J5). */
export interface TokenService {
  createAccessToken(input: { userId: string; now: Date; expiresInMinutes: number }): {
    token: string;
    expiresAt: Date;
  };
  /** Satunnainen token ja sen tiiviste. Vain tiiviste tallennetaan (J5). */
  createRefreshToken(): { token: string; tokenHash: string };
}
