import { createHash, randomBytes } from "node:crypto";
import jwt from "jsonwebtoken";
import type { TokenService } from "../../domain/ports/TokenService.js";

/**
 * Access-token on HS256-allekirjoitettu JWT, jossa on vain käyttäjän tunniste (J3, kielto 8).
 * Refresh-token on satunnainen merkkijono, joka tallennetaan SHA-256-tiivisteenä (J5).
 */
export class JwtTokenService implements TokenService {
  constructor(private readonly secret: string) {}

  createAccessToken(input: { userId: string; now: Date; expiresInMinutes: number }): {
    token: string;
    expiresAt: Date;
  } {
    const issuedAt = Math.floor(input.now.getTime() / 1000);
    const expiresAtSeconds = issuedAt + input.expiresInMinutes * 60;
    const token = jwt.sign(
      { sub: input.userId, iat: issuedAt, exp: expiresAtSeconds },
      this.secret,
      { algorithm: "HS256" },
    );
    return { token, expiresAt: new Date(expiresAtSeconds * 1000) };
  }

  createRefreshToken(): { token: string; tokenHash: string } {
    const token = randomBytes(32).toString("base64url");
    return { token, tokenHash: createHash("sha256").update(token).digest("hex") };
  }
}
