import type { TFunction } from "i18next";
import { useContext } from "react";
import { useTranslation } from "react-i18next";
import { ApiError } from "../api/client";
import type { Settings } from "../api/types";
import { SettingsContext } from "./SettingsContext";

/** Lomakkeen oma tarkistus hylkäsi kentän ennen lähetystä. Avain = kentän nimi, arvo = viesti. */
export class FieldErrors extends Error {
  constructor(readonly fields: Record<string, string>) {
    super("FieldErrors");
  }
}

const BYTES_IN_MEGABYTE = 1024 * 1024;

/** Virhekoodit, joista kenttä on selvä, vaikka vastaus ei nimeä sitä. */
const FIELD_BY_CODE: Record<string, string> = {
  INVALID_EMAIL: "email",
  EMAIL_TAKEN: "email",
  WRONG_CURRENT_PASSWORD: "currentPassword",
  REGISTRATION_NUMBER_TAKEN: "registrationNumber",
  TAXI_NUMBER_TAKEN: "taxiNumber",
  IMAGE_TOO_LARGE: "image",
  IMAGE_TYPE_NOT_ALLOWED: "image",
  IMAGE_UNREADABLE: "image",
  CONSENT_REQUIRED: "consent",
  PASSENGERS_OUT_OF_RANGE: "passengers",
  PASSENGERS_EXCEED_VEHICLE: "passengers",
  VEHICLE_NOT_AVAILABLE: "vehicleId",
  PICKUP_TIME_OUT_OF_RANGE: "pickupDate",
};

export function fieldOf(error: unknown): string | undefined {
  if (!(error instanceof ApiError)) return undefined;
  return error.details.field ?? FIELD_BY_CODE[error.code];
}

/** API:n virhe käyttäjän kielellä. Palvelimen viestiä ei näytetä (ui.md, Kielet). */
export function errorText(t: TFunction, error: unknown, settings: Settings | null): string {
  if (!(error instanceof ApiError)) return t("errors.INTERNAL_ERROR");
  const { code, details } = error;
  const values = {
    ...settings,
    ...details,
    minutes: Math.ceil((details.retryAfterSeconds ?? 60) / 60),
    imageMaxMegabytes: Math.floor((settings?.imageMaxBytes ?? 0) / BYTES_IN_MEGABYTE),
  };
  if (code === "FIELD_INVALID" && details.reason) {
    const reason = t([`fieldErrors.${details.reason}`, "errors.FIELD_INVALID"], values);
    const field = t(`fields.${details.field}`, { defaultValue: "" });
    return field ? `${field}: ${reason}` : reason;
  }
  return t([`errors.${code}`, "errors.INTERNAL_ERROR"], values);
}

export function useErrorText(): (error: unknown) => string {
  const { t } = useTranslation();
  const settings = useContext(SettingsContext);
  return (error) => errorText(t, error, settings);
}
