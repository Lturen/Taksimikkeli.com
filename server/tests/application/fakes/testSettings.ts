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
    ...overrides,
  };
}
