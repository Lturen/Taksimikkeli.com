import type { TokenService } from "../../../src/domain/ports/TokenService.js";

/** Ennustettavat tokenit testeihin. Oikea allekirjoitus testataan API-tasolla (J3). */
export class FakeTokenService implements TokenService {
  private sequence = 0;

  createAccessToken(input: { userId: string; now: Date; expiresInMinutes: number }): {
    token: string;
    expiresAt: Date;
  } {
    return {
      token: `access:${input.userId}:${input.now.toISOString()}`,
      expiresAt: new Date(input.now.getTime() + input.expiresInMinutes * 60_000),
    };
  }

  createRefreshToken(): { token: string; tokenHash: string } {
    this.sequence += 1;
    return { token: `refresh-${this.sequence}`, tokenHash: `hash-of-refresh-${this.sequence}` };
  }
}
