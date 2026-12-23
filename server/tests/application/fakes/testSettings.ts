import type { Settings } from "../../../src/domain/ports/Settings.js";

/**
 * Asetukset testeihin: samat arvot kuin .env.examplessa (asetukset.md, oletukset).
 * Testi voi muuttaa yksittäistä arvoa ilman koodimuutosta (asetustesti, kielto 7).
 */
export function testSettings(overrides: Partial<Settings> = {}): Settings {
  return {
    passwordMinLength: 8,
    passwordMaxLength: 128,
    loginMaxFailedAttempts: 5,
    loginLockoutMinutes: 15,
    accessTokenMinutes: 15,
    refreshTokenDays: 7,
    userNameMaxLength: 100,
    emailMaxLength: 100,
    vehicleNameMaxLength: 100,
    registrationNumberMaxLength: 10,
    taxiNumberMaxLength: 10,
    maxSeats: 8,
    shiftMaxHours: 24,
    shiftInfoMaxLength: 500,
    calendarMaxRangeDays: 62,
    noteMaxLength: 2500,
    notesPageSize: 20,
    blogTitleMaxLength: 150,
    blogContentMaxLength: 10000,
    blogPageSize: 10,
    serviceTitleMaxLength: 100,
    serviceDescriptionMaxLength: 2000,
    announcementTitleMaxLength: 100,
    announcementContentMaxLength: 2000,
    announcementsOnHomePage: 5,
    imageMaxBytes: 15728640,
    imageAltMaxLength: 150,
    pickupMinHoursAhead: 2,
    pickupMaxMonthsAhead: 3,
    rideOrderNameMaxLength: 100,
    rideOrderPhoneMinLength: 5,
    rideOrderPhoneMaxLength: 20,
    rideOrderAddressMaxLength: 200,
    rideOrderDetailsMaxLength: 1000,
    rideOrderMessageMaxLength: 1000,
    rideOrdersPerIpPerHour: 5,
    rideOrderRetentionMonths: 1,
    companyName: "VO-LA Verner Oy",
    ...overrides,
  };
}
