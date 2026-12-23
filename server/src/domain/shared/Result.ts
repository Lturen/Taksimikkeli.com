import type { RuleViolation } from "./RuleViolation.js";

/** Use casen ja arvon tulos: onnistunut arvo tai säännön hylkäys (arkkitehtuuri.md, Konventiot). */
export type Result<T> = { ok: true; value: T } | { ok: false; error: RuleViolation };

/** Onnistunut tulos. */
export function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

/** Hylätty tulos. */
export function fail<T = never>(error: RuleViolation): Result<T> {
  return { ok: false, error };
}
