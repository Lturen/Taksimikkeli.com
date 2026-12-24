import { Router } from "express";
import type { GetCurrentUser } from "../../application/auth/GetCurrentUser.js";
import type { AcceptRideOrder } from "../../application/rideOrders/AcceptRideOrder.js";
import type { GetRideOrder } from "../../application/rideOrders/GetRideOrder.js";
import type { GetRideOrderOptions } from "../../application/rideOrders/GetRideOrderOptions.js";
import type { ListRideOrders } from "../../application/rideOrders/ListRideOrders.js";
import type { RejectRideOrder } from "../../application/rideOrders/RejectRideOrder.js";
import type { SubmitRideOrder } from "../../application/rideOrders/SubmitRideOrder.js";
import {
  decideRideOrderSchema,
  submitRideOrderSchema,
  toRideOrderResponse,
} from "../contracts/rideOrderContracts.js";
import { sendViolation } from "../errors/sendViolation.js";
import { authenticate, currentUserOf } from "../middleware/authenticate.js";
import { clientInfo } from "../middleware/clientInfo.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";

/**
 * Kyytitilaukset /api/ride-orders (speksi 009). Lomake on julkinen, hallinta SuperAdminille;
 * oikeuden tarkistaa use case (kielto 1).
 */
export function rideOrderRoutes(deps: {
  getCurrentUser: GetCurrentUser;
  getRideOrderOptions: GetRideOrderOptions;
  submitRideOrder: SubmitRideOrder;
  listRideOrders: ListRideOrders;
  getRideOrder: GetRideOrder;
  acceptRideOrder: AcceptRideOrder;
  rejectRideOrder: RejectRideOrder;
  timeZone: string;
}): Router {
  const router = Router();

  router.get("/options", async (_req, res) => {
    const result = await deps.getRideOrderOptions.execute();
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(result.value);
  });

  router.post("/", async (req, res) => {
    const parsed = submitRideOrderSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.submitRideOrder.execute({ ...parsed.data, ...clientInfo(req) });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(201).json({ status: "New" }); // ei tunnistetta eikä tietoja (rajapinta.md)
  });

  router.use(authenticate(deps.getCurrentUser)); // tästä eteenpäin vain kirjautuneille

  router.get("/", async (_req, res) => {
    const result = await deps.listRideOrders.execute({ currentUser: currentUserOf(res) });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(result.value.map((o) => toRideOrderResponse(o, deps.timeZone)));
  });

  router.get("/:id", async (req, res) => {
    const result = await deps.getRideOrder.execute({
      currentUser: currentUserOf(res),
      rideOrderId: req.params.id,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toRideOrderResponse(result.value, deps.timeZone));
  });

  for (const [path, useCase] of [
    ["accept", deps.acceptRideOrder],
    ["reject", deps.rejectRideOrder],
  ] as const) {
    router.post(`/:id/${path}`, async (req, res) => {
      const parsed = decideRideOrderSchema.safeParse(req.body);
      if (!parsed.success) return sendInvalidRequest(res);

      const result = await useCase.execute({
        currentUser: currentUserOf(res),
        rideOrderId: String(req.params["id"]),
        ...parsed.data,
      });
      if (!result.ok) return sendViolation(res, result.error);
      const { rideOrder, emailSent } = result.value;
      return res
        .status(200)
        .json({ rideOrder: toRideOrderResponse(rideOrder, deps.timeZone), emailSent });
    });
  }

  return router;
}
