import { RefreshToken } from "../../domain/auth/RefreshToken.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { TokenService } from "../../domain/ports/TokenService.js";
import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import type { User } from "../../domain/users/User.js";
import type { CurrentUser } from "../shared/CurrentUser.js";

/** Kirjautumisen ja uusimisen tulos. Refresh-token menee evästeeseen, ei vastauksen runkoon (A84). */
export interface AuthSession {
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
  user: CurrentUser;
}

/** Kutsujan tiedot vastaukseen. */
export function toCurrentUser(user: User): CurrentUser {
  return { id: user.id, name: user.name, email: user.email.value, role: user.role };
}

/**
 * Luo uuden access-tokenin (J3) ja uuden refresh-tokenin, joka tallennetaan tiivisteenä (J5).
 * Käytetään kirjautumisessa (001) ja uusimisessa (002 A3). Ajetaan use casen transaktiossa.
 */
export async function issueSession(input: {
  repos: Repositories;
  user: User;
  tokenService: TokenService;
  settings: Settings;
  now: Date;
}): Promise<AuthSession> {
  const { repos, user, tokenService, settings, now } = input;

  const access = tokenService.createAccessToken({
    userId: user.id,
    role: user.role,
    now,
    expiresInMinutes: settings.accessTokenMinutes,
  });
  const refresh = tokenService.createRefreshToken();
  const refreshToken = RefreshToken.create({
    id: repos.refreshTokens.nextId(),
    userId: user.id,
    tokenHash: refresh.tokenHash,
    now,
    validForDays: settings.refreshTokenDays,
  });
  await repos.refreshTokens.add(refreshToken);

  return {
    accessToken: access.token,
    accessTokenExpiresAt: access.expiresAt,
    refreshToken: refresh.token,
    refreshTokenExpiresAt: refreshToken.expiresAt,
    user: toCurrentUser(user),
  };
}
