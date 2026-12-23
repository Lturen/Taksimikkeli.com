import type { RuleViolation } from "../../domain/shared/RuleViolation.js";

/** Virhekoodi → HTTP-status (rajapinta.md, Virhekoodit). Täydentyy speksi kerrallaan. */
const STATUS_BY_CODE: Readonly<Record<string, number>> = {
  INVALID_REQUEST: 400,
  AUTH_REQUIRED: 401,
  TOKEN_EXPIRED: 401,
  LOGIN_FAILED: 401,
  FORBIDDEN: 403,
  SUPERADMIN_PROTECTED: 403,
  OWN_PASSWORD_REQUIRES_CURRENT: 403,
  USER_NOT_FOUND: 404,
  VEHICLE_NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
  REGISTRATION_NUMBER_TAKEN: 409,
  TAXI_NUMBER_TAKEN: 409,
  FIELD_INVALID: 422,
  INVALID_EMAIL: 422,
  WRONG_CURRENT_PASSWORD: 422,
  TOO_MANY_ATTEMPTS: 429,
};

/** Muuttaa use casen hylkäyksen statuskoodiksi ja virhevastauksen rungoksi. */
export function ruleViolationToHttp(error: RuleViolation): {
  status: number;
  body: { code: string; message: string; details?: Readonly<Record<string, unknown>> };
} {
  const status = STATUS_BY_CODE[error.code];
  if (status === undefined) throw new Error(`Virhekoodille ${error.code} ei ole statusta`);
  const body =
    error.details === undefined
      ? { code: error.code, message: error.message }
      : { code: error.code, message: error.message, details: error.details };
  return { status, body };
}
