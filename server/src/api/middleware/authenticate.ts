import type { RequestHandler, Response } from "express";
import type { GetCurrentUser } from "../../application/auth/GetCurrentUser.js";
import type { CurrentUser } from "../../application/shared/CurrentUser.js";
import { ruleViolationToHttp } from "../errors/ruleViolationToHttp.js";

/**
 * Suojattu reitti: lukee access-tokenin otsikosta `Authorization: Bearer ...` ja hakee
 * kutsujan use casella (J4). Middleware ei tarkista oikeuksia (kielto 1).
 */
export function authenticate(getCurrentUser: GetCurrentUser): RequestHandler {
  return async (req, res, next) => {
    const header = req.get("authorization") ?? "";
    const accessToken = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : null;

    const result = await getCurrentUser.execute({ accessToken });
    if (!result.ok) {
      const { status, body } = ruleViolationToHttp(result.error);
      res.status(status).json(body);
      return;
    }
    res.locals["currentUser"] = result.value;
    next();
  };
}

/** Kutsuja suojatulla reitillä. Kaatuu, jos reitiltä puuttuu `authenticate`. */
export function currentUserOf(res: Response): CurrentUser {
  const user: unknown = res.locals["currentUser"];
  if (typeof user !== "object" || user === null) {
    throw new Error("Reitiltä puuttuu authenticate-middleware");
  }
  return user as CurrentUser;
}
