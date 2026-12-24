import type { Settings } from "../../domain/ports/Settings.js";
import { ok, type Result } from "../../domain/shared/Result.js";

/** Lomakkeiden rajat (asetukset.md, Julkinen-sarake). Lista on suljettu, joten uusi asetus ei vuoda. */
const PUBLIC_KEYS = [
  "passwordMinLength",
  "passwordMaxLength",
  "userNameMaxLength",
  "emailMaxLength",
  "vehicleNameMaxLength",
  "registrationNumberMaxLength",
  "taxiNumberMaxLength",
  "maxSeats",
  "shiftMaxHours",
  "shiftInfoMaxLength",
  "calendarMaxRangeDays",
  "noteMaxLength",
  "blogTitleMaxLength",
  "blogContentMaxLength",
  "imageMaxBytes",
  "imageAltMaxLength",
  "serviceTitleMaxLength",
  "serviceDescriptionMaxLength",
  "announcementTitleMaxLength",
  "announcementContentMaxLength",
  "rideOrderNameMaxLength",
  "rideOrderPhoneMinLength",
  "rideOrderPhoneMaxLength",
  "rideOrderAddressMaxLength",
  "rideOrderDetailsMaxLength",
  "rideOrderMessageMaxLength",
  "pickupMinHoursAhead",
  "pickupMaxMonthsAhead",
] as const;

/** Julkiset asetukset. */
export type PublicSettings = Pick<Settings, (typeof PUBLIC_KEYS)[number]>;

/** Riippuvuudet konstruktorissa. */
export interface GetPublicSettingsDeps {
  settings: Settings;
}

/** Use case: rajat, joita frontend käyttää lomakkeissa. Ei palvelimen sisäisiä arvoja. */
export class GetPublicSettings {
  constructor(private readonly deps: GetPublicSettingsDeps) {}

  async execute(): Promise<Result<PublicSettings>> {
    const { settings } = this.deps;
    return ok(Object.fromEntries(PUBLIC_KEYS.map((key) => [key, settings[key]])) as PublicSettings);
  }
}
