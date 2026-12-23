import { z } from "zod";
import type { AuthSession } from "../../application/auth/issueSession.js";
import type { CurrentUser } from "../../application/shared/CurrentUser.js";
import { formatDateTime } from "./dateTime.js";

/** POST /api/auth/login – pyynnön kentät ja tyypit. Muodot tarkistaa Domain (A85, kielto 2). */
export const loginRequestSchema = z.object({
  email: z.string(),
  password: z.string(),
});

/** Me (rajapinta.md). */
export interface MeResponse {
  id: string;
  name: string;
  email: string;
  role: "SuperAdmin" | "Admin";
}

/** AuthResult (rajapinta.md). Refresh-token ei ole rungossa (A84). */
export interface AuthResultResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  user: MeResponse;
}

/** Muuttaa use casen käyttäjän vastauksen muotoon. */
export function toMeResponse(user: CurrentUser): MeResponse {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

/** Muuttaa kirjautumisen tai uusimisen tuloksen vastauksen muotoon. */
export function toAuthResultResponse(result: AuthSession, timeZone: string): AuthResultResponse {
  return {
    accessToken: result.accessToken,
    accessTokenExpiresAt: formatDateTime(result.accessTokenExpiresAt, timeZone),
    user: toMeResponse(result.user),
  };
}
