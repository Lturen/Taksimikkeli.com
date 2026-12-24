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
  SHIFT_NOT_FOUND: 404,
  BLOG_POST_NOT_FOUND: 404,
  SERVICE_NOT_FOUND: 404,
  ANNOUNCEMENT_NOT_FOUND: 404,
  RIDE_ORDER_NOT_FOUND: 404,
  NOTE_NOT_FOUND: 404,
  EMAIL_TAKEN: 409,
  SERVICE_TITLE_TAKEN: 409,
  REGISTRATION_NUMBER_TAKEN: 409,
  TAXI_NUMBER_TAKEN: 409,
  VEHICLE_HAS_UPCOMING_SHIFTS: 409,
  VEHICLE_HAS_ACTIVE_SHIFT: 409,
  VEHICLE_ON_SHIFT: 409,
  DRIVER_ON_SHIFT: 409,
  VEHICLE_IN_SERVICE: 409,
  SHIFT_ONLY_END_EDITABLE: 409,
  SHIFT_ALREADY_STARTED: 409,
  SHIFT_ENDED: 409,
  NO_VEHICLES_AVAILABLE: 409,
  RIDE_ORDER_ALREADY_DECIDED: 409,
  PICKUP_TIME_PASSED: 409,
  FIELD_INVALID: 422,
  REFERENCE_NOT_FOUND: 422,
  INVALID_TIME_RANGE: 422,
  SHIFT_TOO_LONG: 422,
  SHIFT_START_IN_PAST: 422,
  SHIFT_END_IN_PAST: 422,
  CALENDAR_RANGE_TOO_LONG: 422,
  FINNISH_TEXT_REQUIRED: 422,
  IMAGE_TOO_LARGE: 422,
  IMAGE_TYPE_NOT_ALLOWED: 422,
  TOO_MANY_IMAGES: 422,
  IMAGE_UNREADABLE: 422,
  CONSENT_REQUIRED: 422,
  PICKUP_TIME_OUT_OF_RANGE: 422,
  PASSENGERS_OUT_OF_RANGE: 422,
  PASSENGERS_EXCEED_VEHICLE: 422,
  VEHICLE_NOT_AVAILABLE: 422,
  INVALID_EMAIL: 422,
  WRONG_CURRENT_PASSWORD: 422,
  TOO_MANY_ATTEMPTS: 429,
  TOO_MANY_RIDE_ORDERS: 429,
  IMAGE_SAVE_FAILED: 500,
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
