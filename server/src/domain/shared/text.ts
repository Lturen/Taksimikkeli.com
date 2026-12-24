import { fail, ok, type Result } from "./Result.js";
import { ruleViolation } from "./RuleViolation.js";

/** Pakollinen teksti: välilyönnit poistetaan päistä, ja pituus on 1–`max` merkkiä. */
export function requiredText(
  field: string,
  label: string,
  raw: string,
  max: number,
): Result<string> {
  const text = optionalText(field, label, raw, max);
  if (!text.ok) return text;
  return text.value === null
    ? fail(ruleViolation("FIELD_INVALID", `${label} on pakollinen.`, { field, reason: "required" }))
    : ok(text.value);
}

/** Valinnainen teksti, enintään `max` merkkiä. Tyhjä tarkoittaa puuttuvaa (`null`). */
export function optionalText(
  field: string,
  label: string,
  raw: string | null | undefined,
  max: number,
): Result<string | null> {
  const value = raw?.trim() ?? "";
  if ([...value].length > max) {
    return fail(
      ruleViolation("FIELD_INVALID", `${label} on liian pitkä (enintään ${max} merkkiä).`, {
        field,
        reason: "tooLong",
        max,
      }),
    );
  }
  return ok(value === "" ? null : value);
}
