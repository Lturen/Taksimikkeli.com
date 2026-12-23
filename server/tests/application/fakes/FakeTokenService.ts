import type { AccessTokenCheck, TokenService } from "../../../src/domain/ports/TokenService.js";
import type { Role } from "../../../src/domain/users/Role.js";

/**
 * Ennustettavat tokenit testeihin. Oikea allekirjoitus testataan API-tasolla (J3).
 * Access-token: `access|<userId>|<role>|<päättymishetki ISO>`.
 */
export class FakeTokenService implements TokenService {
  private sequence = 0;

  createAccessToken(input: { userId: string; role: Role; now: Date; expiresInMinutes: number }): {
    token: string;
    expiresAt: Date;
  } {
    const expiresAt = new Date(input.now.getTime() + input.expiresInMinutes * 60_000);
    return { token: `access|${input.userId}|${input.role}|${expiresAt.toISOString()}`, expiresAt };
  }

  verifyAccessToken(token: string, now: Date): AccessTokenCheck {
    const [kind, userId, , expiresAt] = token.split("|");
    if (kind !== "access" || !userId || !expiresAt) return { ok: false, reason: "invalid" };
    if (now >= new Date(expiresAt)) return { ok: false, reason: "expired" };
    return { ok: true, userId };
  }

  createRefreshToken(): { token: string; tokenHash: string } {
    this.sequence += 1;
    const token = `refresh-${this.sequence}`;
    return { token, tokenHash: this.hashRefreshToken(token) };
  }

  hashRefreshToken(token: string): string {
    return `hash-of-${token}`;
  }
}
