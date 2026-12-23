import { Router } from "express";
import type { GetCurrentUser } from "../../application/auth/GetCurrentUser.js";
import { toMeResponse } from "../contracts/authContracts.js";
import { authenticate, currentUserOf } from "../middleware/authenticate.js";

/** Oma tili: GET /api/me (rajapinta.md). Speksi 003 lisää käyttäjien hallinnan. */
export function meRoutes(deps: { getCurrentUser: GetCurrentUser }): Router {
  const router = Router();

  router.get("/", authenticate(deps.getCurrentUser), (_req, res) => {
    res.status(200).json(toMeResponse(currentUserOf(res)));
  });

  return router;
}
