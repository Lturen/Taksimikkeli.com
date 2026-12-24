import { fail, ok, type Result } from "./Result.js";
import { ruleViolation } from "./RuleViolation.js";

const MINUTE_MS = 60 * 1000;

/** Hetken minuutin alku. */
export function startOfMinute(instant: Date): Date {
  return new Date(Math.floor(instant.getTime() / MINUTE_MS) * MINUTE_MS);
}

/** Hylkää ajan, jossa on sekunteja: ajat annetaan minuutin tarkkuudella (rajapinta.md, Ajat). */
export function requireFullMinute(field: string, instant: Date): Result<void> {
  if (instant.getTime() % MINUTE_MS === 0) return ok(undefined);
  return fail(
    ruleViolation("FIELD_INVALID", "Ajat annetaan minuutin tarkkuudella.", {
      field,
      reason: "format",
    }),
  );
}
