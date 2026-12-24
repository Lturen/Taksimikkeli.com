import { Router } from "express";
import type { GetCurrentUser } from "../../application/auth/GetCurrentUser.js";
import type { CreateService } from "../../application/services/CreateService.js";
import type { DeleteService } from "../../application/services/DeleteService.js";
import type { ListServices } from "../../application/services/ListServices.js";
import type { ReorderServices } from "../../application/services/ReorderServices.js";
import type { UpdateService } from "../../application/services/UpdateService.js";
import {
  createServiceSchema,
  reorderServicesSchema,
  toServiceResponse,
  updateServiceSchema,
} from "../contracts/serviceContracts.js";
import { sendViolation } from "../errors/sendViolation.js";
import { authenticate, currentUserOf } from "../middleware/authenticate.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";
import { formData, formImage, imageForm } from "../middleware/imageForm.js";

/** Palveluiden hallinta /api/services (speksi 007). Oikeuden tarkistaa use case (kielto 1). */
export function serviceRoutes(deps: {
  getCurrentUser: GetCurrentUser;
  listServices: ListServices;
  createService: CreateService;
  updateService: UpdateService;
  reorderServices: ReorderServices;
  deleteService: DeleteService;
  imageMaxBytes: number;
  timeZone: string;
}): Router {
  const router = Router();
  router.use(authenticate(deps.getCurrentUser));
  const form = imageForm(deps.imageMaxBytes);

  router.get("/", async (_req, res) => {
    const result = await deps.listServices.execute({ currentUser: currentUserOf(res) });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(result.value.map((s) => toServiceResponse(s, deps.timeZone)));
  });

  router.post("/", form, async (req, res) => {
    const parsed = createServiceSchema.safeParse(formData(req));
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.createService.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
      image: formImage(req),
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(201).json(toServiceResponse(result.value, deps.timeZone));
  });

  // Ennen reittiä /:id, jotta "order" ei tulkita tunnisteeksi.
  router.put("/order", async (req, res) => {
    const parsed = reorderServicesSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.reorderServices.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(result.value.map((s) => toServiceResponse(s, deps.timeZone)));
  });

  router.put("/:id", form, async (req, res) => {
    const parsed = updateServiceSchema.safeParse(formData(req));
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.updateService.execute({
      currentUser: currentUserOf(res),
      serviceId: String(req.params["id"]),
      ...parsed.data,
      image: formImage(req),
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toServiceResponse(result.value, deps.timeZone));
  });

  router.delete("/:id", async (req, res) => {
    const result = await deps.deleteService.execute({
      currentUser: currentUserOf(res),
      serviceId: req.params.id,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(204).end();
  });

  return router;
}
