import type { Response } from "express";
import type { RuleViolation } from "../../domain/shared/RuleViolation.js";
import { ruleViolationToHttp } from "./ruleViolationToHttp.js";

/**
 * Lähettää use casen hylkäyksen virhevastauksena (rajapinta.md, Virhevastaus). Odotusaika menee myös
 * otsikkoon `Retry-After` (429).
 */
export function sendViolation(res: Response, error: RuleViolation): Response {
  const { status, body } = ruleViolationToHttp(error);
  const retryAfter = body.details?.["retryAfterSeconds"];
  if (typeof retryAfter === "number") res.set("Retry-After", String(retryAfter));
  return res.status(status).json(body);
}
