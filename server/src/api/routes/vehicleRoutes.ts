import { Router } from "express";
import type { GetCurrentUser } from "../../application/auth/GetCurrentUser.js";
import type { GetVehiclesOnDuty } from "../../application/shifts/GetVehiclesOnDuty.js";
import type { CreateVehicle } from "../../application/vehicles/CreateVehicle.js";
import type { DeleteVehicle } from "../../application/vehicles/DeleteVehicle.js";
import type { ListVehicles } from "../../application/vehicles/ListVehicles.js";
import type { SetVehicleStatus } from "../../application/vehicles/SetVehicleStatus.js";
import type { UpdateVehicle } from "../../application/vehicles/UpdateVehicle.js";
import {
  createVehicleSchema,
  toVehicleResponse,
  updateVehicleSchema,
  vehicleStatusRequestSchema,
} from "../contracts/vehicleContracts.js";
import { toVehiclesOnDutyResponse } from "../contracts/shiftContracts.js";
import { sendViolation } from "../errors/sendViolation.js";
import { authenticate, currentUserOf } from "../middleware/authenticate.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";
import { formData, formImage, imageForm } from "../middleware/imageForm.js";

/** Autot /api/vehicles (speksi 004). Oikeuden tarkistaa use case (kielto 1). */
export function vehicleRoutes(deps: {
  getCurrentUser: GetCurrentUser;
  listVehicles: ListVehicles;
  createVehicle: CreateVehicle;
  updateVehicle: UpdateVehicle;
  setVehicleStatus: SetVehicleStatus;
  deleteVehicle: DeleteVehicle;
  getVehiclesOnDuty: GetVehiclesOnDuty;
  imageMaxBytes: number;
  timeZone: string;
}): Router {
  const router = Router();
  router.use(authenticate(deps.getCurrentUser));
  const form = imageForm(deps.imageMaxBytes);

  router.get("/", async (_req, res) => {
    const result = await deps.listVehicles.execute({ currentUser: currentUserOf(res) });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(result.value.map((v) => toVehicleResponse(v, deps.timeZone)));
  });

  router.get("/on-duty", async (_req, res) => {
    const result = await deps.getVehiclesOnDuty.execute({ currentUser: currentUserOf(res) });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toVehiclesOnDutyResponse(result.value, deps.timeZone));
  });

  router.post("/", form, async (req, res) => {
    const parsed = createVehicleSchema.safeParse(formData(req));
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.createVehicle.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
      image: formImage(req),
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(201).json(toVehicleResponse(result.value, deps.timeZone));
  });

  router.put("/:id", form, async (req, res) => {
    const parsed = updateVehicleSchema.safeParse(formData(req));
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.updateVehicle.execute({
      currentUser: currentUserOf(res),
      vehicleId: String(req.params["id"]),
      ...parsed.data,
      image: formImage(req),
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toVehicleResponse(result.value, deps.timeZone));
  });

  router.put("/:id/status", async (req, res) => {
    const parsed = vehicleStatusRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.setVehicleStatus.execute({
      currentUser: currentUserOf(res),
      vehicleId: req.params.id,
      status: parsed.data.status,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toVehicleResponse(result.value, deps.timeZone));
  });

  router.delete("/:id", async (req, res) => {
    const result = await deps.deleteVehicle.execute({
      currentUser: currentUserOf(res),
      vehicleId: req.params.id,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(204).end();
  });

  return router;
}
