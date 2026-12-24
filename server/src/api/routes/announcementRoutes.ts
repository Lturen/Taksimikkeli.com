import { Router } from "express";
import type { CreateAnnouncement } from "../../application/announcements/CreateAnnouncement.js";
import type { DeleteAnnouncement } from "../../application/announcements/DeleteAnnouncement.js";
import type { ListAnnouncements } from "../../application/announcements/ListAnnouncements.js";
import type { UpdateAnnouncement } from "../../application/announcements/UpdateAnnouncement.js";
import type { GetCurrentUser } from "../../application/auth/GetCurrentUser.js";
import {
  createAnnouncementSchema,
  toAnnouncementResponse,
  updateAnnouncementSchema,
} from "../contracts/announcementContracts.js";
import { sendViolation } from "../errors/sendViolation.js";
import { authenticate, currentUserOf } from "../middleware/authenticate.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";

/** Ilmoitusten hallinta /api/announcements (speksi 008). Oikeuden tarkistaa use case (kielto 1). */
export function announcementRoutes(deps: {
  getCurrentUser: GetCurrentUser;
  listAnnouncements: ListAnnouncements;
  createAnnouncement: CreateAnnouncement;
  updateAnnouncement: UpdateAnnouncement;
  deleteAnnouncement: DeleteAnnouncement;
  timeZone: string;
}): Router {
  const router = Router();
  router.use(authenticate(deps.getCurrentUser));

  router.get("/", async (_req, res) => {
    const result = await deps.listAnnouncements.execute({ currentUser: currentUserOf(res) });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(result.value.map((a) => toAnnouncementResponse(a, deps.timeZone)));
  });

  router.post("/", async (req, res) => {
    const parsed = createAnnouncementSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.createAnnouncement.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(201).json(toAnnouncementResponse(result.value, deps.timeZone));
  });

  router.put("/:id", async (req, res) => {
    const parsed = updateAnnouncementSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.updateAnnouncement.execute({
      currentUser: currentUserOf(res),
      announcementId: req.params.id,
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toAnnouncementResponse(result.value, deps.timeZone));
  });

  router.delete("/:id", async (req, res) => {
    const result = await deps.deleteAnnouncement.execute({
      currentUser: currentUserOf(res),
      announcementId: req.params.id,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(204).end();
  });

  return router;
}
