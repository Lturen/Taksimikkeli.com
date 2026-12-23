import { Router, type Response } from "express";
import type { GetCurrentUser } from "../../application/auth/GetCurrentUser.js";
import type { ChangeOwnEmail } from "../../application/users/ChangeOwnEmail.js";
import type { ChangeOwnPassword } from "../../application/users/ChangeOwnPassword.js";
import type { CreateEmployee } from "../../application/users/CreateEmployee.js";
import type { DeleteEmployee } from "../../application/users/DeleteEmployee.js";
import type { ListUsers } from "../../application/users/ListUsers.js";
import type { SetEmployeePassword } from "../../application/users/SetEmployeePassword.js";
import type { UpdateEmployee } from "../../application/users/UpdateEmployee.js";
import type { RuleViolation } from "../../domain/shared/RuleViolation.js";
import { toMeResponse } from "../contracts/authContracts.js";
import {
  changeEmailRequestSchema,
  changePasswordRequestSchema,
  createUserRequestSchema,
  setPasswordRequestSchema,
  toUserResponse,
  updateUserRequestSchema,
} from "../contracts/userContracts.js";
import { ruleViolationToHttp } from "../errors/ruleViolationToHttp.js";
import { authenticate, currentUserOf } from "../middleware/authenticate.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";
import { sendSession, type CookieOptions } from "./sessionResponse.js";

/** Oma tili /api/me (speksit 002 ja 003). */
export function meRoutes(deps: {
  getCurrentUser: GetCurrentUser;
  changeOwnPassword: ChangeOwnPassword;
  changeOwnEmail: ChangeOwnEmail;
  cookie: CookieOptions;
  timeZone: string;
}): Router {
  const router = Router();
  router.use(authenticate(deps.getCurrentUser));

  router.get("/", (_req, res) => {
    res.status(200).json(toMeResponse(currentUserOf(res)));
  });

  router.put("/password", async (req, res) => {
    const parsed = changePasswordRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.changeOwnPassword.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return sendSession(res, result.value, deps); // 003 O5: tämä laite pysyy kirjautuneena
  });

  router.put("/email", async (req, res) => {
    const parsed = changeEmailRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.changeOwnEmail.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toMeResponse(result.value));
  });

  return router;
}

/** Käyttäjien hallinta /api/users (speksi 003). Oikeuden tarkistaa use case (kielto 1). */
export function userRoutes(deps: {
  getCurrentUser: GetCurrentUser;
  listUsers: ListUsers;
  createEmployee: CreateEmployee;
  updateEmployee: UpdateEmployee;
  deleteEmployee: DeleteEmployee;
  setEmployeePassword: SetEmployeePassword;
  timeZone: string;
}): Router {
  const router = Router();
  router.use(authenticate(deps.getCurrentUser));

  router.get("/", async (_req, res) => {
    const result = await deps.listUsers.execute({ currentUser: currentUserOf(res) });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(result.value.map((user) => toUserResponse(user, deps.timeZone)));
  });

  router.post("/", async (req, res) => {
    const parsed = createUserRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.createEmployee.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(201).json(toUserResponse(result.value, deps.timeZone));
  });

  router.put("/:id", async (req, res) => {
    const parsed = updateUserRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.updateEmployee.execute({
      currentUser: currentUserOf(res),
      userId: req.params.id,
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toUserResponse(result.value, deps.timeZone));
  });

  router.delete("/:id", async (req, res) => {
    const result = await deps.deleteEmployee.execute({
      currentUser: currentUserOf(res),
      userId: req.params.id,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(204).end();
  });

  router.put("/:id/password", async (req, res) => {
    const parsed = setPasswordRequestSchema.safeParse(req.body);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.setEmployeePassword.execute({
      currentUser: currentUserOf(res),
      userId: req.params.id,
      ...parsed.data,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(204).end();
  });

  return router;
}

function sendViolation(res: Response, error: RuleViolation): Response {
  const { status, body } = ruleViolationToHttp(error);
  return res.status(status).json(body);
}
