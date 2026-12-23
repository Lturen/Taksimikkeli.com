import type { Response } from "express";
import type { AuthSession } from "../../application/auth/issueSession.js";
import { toAuthResultResponse } from "../contracts/authContracts.js";

/** Evästeen asetukset (A84). `secure` on pois vain kehityksessä ja testeissä. */
export interface CookieOptions {
  secure: boolean;
}

/** Evästeen nimi ja polku (rajapinta.md, Tunnistautuminen). */
export const REFRESH_COOKIE = "refreshToken";
const REFRESH_COOKIE_PATH = "/api/auth";

/** 200 AuthResult ja uusi refresh-eväste: kirjautuminen, uusiminen ja oman salasanan vaihto. */
export function sendSession(
  res: Response,
  session: AuthSession,
  options: { cookie: CookieOptions; timeZone: string },
): Response {
  res.cookie(REFRESH_COOKIE, session.refreshToken, {
    ...cookieAttributes(options.cookie),
    expires: session.refreshTokenExpiresAt,
  });
  return res.status(200).json(toAuthResultResponse(session, options.timeZone));
}

/** Poistaa refresh-evästeen selaimesta. */
export function clearRefreshCookie(res: Response, cookie: CookieOptions): void {
  res.clearCookie(REFRESH_COOKIE, cookieAttributes(cookie));
}

function cookieAttributes(cookie: CookieOptions) {
  return {
    httpOnly: true,
    secure: cookie.secure,
    sameSite: "strict" as const,
    path: REFRESH_COOKIE_PATH,
  };
}
