import { Router, type Response } from "express";
import type { Login } from "../../application/auth/Login.js";
import { loginRequestSchema, toAuthResultResponse } from "../contracts/authContracts.js";
import { ruleViolationToHttp } from "../errors/ruleViolationToHttp.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";

/** Evästeen asetukset (A84). `secure` on pois vain kehityksessä ja testeissä. */
export interface CookieOptions {
  secure: boolean;
}

/** Evästeen nimi ja polku (rajapinta.md, Tunnistautuminen). */
export const REFRESH_COOKIE = "refreshToken";
const REFRESH_COOKIE_PATH = "/api/auth";

/** Reitit /api/auth (speksit 001 ja 002). Reitti ei tarkista sääntöjä (kielto 1). */
export function authRoutes(deps: {
  login: Login;
  cookie: CookieOptions;
  timeZone: string;
}): Router {
  const router = Router();

  router.post("/login", async (req, res) => {
    const parsed = loginRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res); // 001 H4; arvoa ei kirjata lokiin (H6)

    const result = await deps.login.execute(parsed.data);
    if (!result.ok) {
      const { status, body } = ruleViolationToHttp(result.error);
      return res.status(status).json(body);
    }

    setRefreshCookie(
      res,
      result.value.refreshToken,
      result.value.refreshTokenExpiresAt,
      deps.cookie,
    );
    return res.status(200).json(toAuthResultResponse(result.value, deps.timeZone));
  });

  return router;
}

function setRefreshCookie(
  res: Response,
  token: string,
  expiresAt: Date,
  cookie: CookieOptions,
): void {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: cookie.secure,
    sameSite: "strict",
    path: REFRESH_COOKIE_PATH,
    expires: expiresAt,
  });
}
