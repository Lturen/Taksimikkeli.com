import { Router } from "express";
import type { Login } from "../../application/auth/Login.js";
import type { Logout } from "../../application/auth/Logout.js";
import type { RefreshSession } from "../../application/auth/RefreshSession.js";
import { loginRequestSchema } from "../contracts/authContracts.js";
import { sendViolation } from "../errors/sendViolation.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";
import {
  clearRefreshCookie,
  REFRESH_COOKIE,
  sendSession,
  type CookieOptions,
} from "./sessionResponse.js";

/** Reitit /api/auth (speksit 001 ja 002). Reitti ei tarkista sääntöjä (kielto 1). */
export function authRoutes(deps: {
  login: Login;
  refreshSession: RefreshSession;
  logout: Logout;
  cookie: CookieOptions;
  timeZone: string;
}): Router {
  const router = Router();

  router.post("/login", async (req, res) => {
    const parsed = loginRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res); // 001 H4; arvoa ei kirjata lokiin (H6)

    const result = await deps.login.execute(parsed.data);
    if (!result.ok) {
      return sendViolation(res, result.error);
    }
    return sendSession(res, result.value, deps);
  });

  router.post("/refresh", async (req, res) => {
    const result = await deps.refreshSession.execute({
      refreshToken: refreshCookieOf(req.cookies),
    });
    if (!result.ok) {
      clearRefreshCookie(res, deps.cookie); // 002 H4–H10
      return sendViolation(res, result.error);
    }
    return sendSession(res, result.value, deps);
  });

  router.post("/logout", async (req, res) => {
    await deps.logout.execute({ refreshToken: refreshCookieOf(req.cookies) });
    clearRefreshCookie(res, deps.cookie); // 002 O6: aina 204
    return res.status(204).end();
  });

  return router;
}

function refreshCookieOf(cookies: unknown): string | null {
  if (typeof cookies !== "object" || cookies === null) return null;
  const value: unknown = (cookies as Record<string, unknown>)[REFRESH_COOKIE];
  return typeof value === "string" && value !== "" ? value : null;
}
