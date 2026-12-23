import type { Response } from "express";
import type { RuleViolation } from "../../domain/shared/RuleViolation.js";
import { ruleViolationToHttp } from "./ruleViolationToHttp.js";

/** Lähettää use casen hylkäyksen virhevastauksena (rajapinta.md, Virhevastaus). */
export function sendViolation(res: Response, error: RuleViolation): Response {
  const { status, body } = ruleViolationToHttp(error);
  return res.status(status).json(body);
}
