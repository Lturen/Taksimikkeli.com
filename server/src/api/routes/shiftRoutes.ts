import { Router } from "express";
import type { GetCurrentUser } from "../../application/auth/GetCurrentUser.js";
import type { CreateShift } from "../../application/shifts/CreateShift.js";
import type { DeleteShift } from "../../application/shifts/DeleteShift.js";
import type { GetCalendar } from "../../application/shifts/GetCalendar.js";
import type { UpdateShift } from "../../application/shifts/UpdateShift.js";
import {
  calendarQuerySchema,
  shiftRequestSchema,
  toCalendarResponse,
  toShiftResponse,
} from "../contracts/shiftContracts.js";
import { sendViolation } from "../errors/sendViolation.js";
import { authenticate, currentUserOf } from "../middleware/authenticate.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";

/** Vuorot /api/shifts (speksi 005). Oikeuden tarkistaa use case (kielto 1). */
export function shiftRoutes(deps: {
  getCurrentUser: GetCurrentUser;
  createShift: CreateShift;
  updateShift: UpdateShift;
  deleteShift: DeleteShift;
  timeZone: string;
}): Router {
  const router = Router();
  router.use(authenticate(deps.getCurrentUser));

  router.post("/", async (req, res) => {
    const parsed = shiftRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.createShift.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(201).json(toShiftResponse(result.value, deps.timeZone));
  });

  router.put("/:id", async (req, res) => {
    const parsed = shiftRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.updateShift.execute({
      currentUser: currentUserOf(res),
      shiftId: req.params.id,
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toShiftResponse(result.value, deps.timeZone));
  });

  router.delete("/:id", async (req, res) => {
    const result = await deps.deleteShift.execute({
      currentUser: currentUserOf(res),
      shiftId: req.params.id,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(204).end();
  });

  return router;
}

/** Kalenteri /api/calendar kaikille kirjautuneille (V6). */
export function calendarRoutes(deps: {
  getCurrentUser: GetCurrentUser;
  getCalendar: GetCalendar;
  timeZone: string;
}): Router {
  const router = Router();
  router.use(authenticate(deps.getCurrentUser));

  router.get("/", async (req, res) => {
    const parsed = calendarQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.getCalendar.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toCalendarResponse(result.value, deps.timeZone));
  });

  return router;
}
