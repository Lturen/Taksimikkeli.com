import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import type { AccessTokenCheck, TokenService } from "../../domain/ports/TokenService.js";
import type { Role } from "../../domain/users/Role.js";

/**
 * Access-token on HS256-allekirjoitettu JWT, jossa on käyttäjästä vain tunniste ja rooli
 * (J3, spec 002 A2). Rooli ei ole tarkistuksen tuloksessa, koska sitä ei lueta (kielto 8).
 * Refresh-token on satunnainen merkkijono, joka tallennetaan SHA-256-tiivisteenä (J5).
 */
export class JwtTokenService implements TokenService {
  constructor(private readonly secret: string) {}

  createAccessToken(input: { userId: string; role: Role; now: Date; expiresInMinutes: number }): {
    token: string;
    expiresAt: Date;
  } {
    const issuedAt = Math.floor(input.now.getTime() / 1000);
    const expiresAtSeconds = issuedAt + input.expiresInMinutes * 60;
    const token = jwt.sign(
      { sub: input.userId, role: input.role, iat: issuedAt, exp: expiresAtSeconds },
      this.secret,
      { algorithm: "HS256" },
    );
    return { token, expiresAt: new Date(expiresAtSeconds * 1000) };
  }

  /** Voimassaolo lasketaan annetusta hetkestä, ei koneen kellosta (spec 002 O7). */
  verifyAccessToken(token: string, now: Date): AccessTokenCheck {
    try {
      const payload = jwt.verify(token, this.secret, {
        algorithms: ["HS256"],
        clockTimestamp: Math.floor(now.getTime() / 1000),
      });
      if (typeof payload === "string" || typeof payload.sub !== "string") {
        return { ok: false, reason: "invalid" };
      }
      return { ok: true, userId: payload.sub };
    } catch (error) {
      return { ok: false, reason: error instanceof jwt.TokenExpiredError ? "expired" : "invalid" };
    }
  }

  createRefreshToken(): { token: string; tokenHash: string } {
    const token = randomBytes(32).toString("base64url");
    return { token, tokenHash: this.hashRefreshToken(token) };
  }

  hashRefreshToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }
}
