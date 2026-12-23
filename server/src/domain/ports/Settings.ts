/** Portti: asetukset (asetukset.md). Säännöt saavat luvut parametrina (kielto 7). */
export interface Settings {
  readonly passwordMinLength: number;
  readonly passwordMaxLength: number;
  readonly loginMaxFailedAttempts: number;
  readonly loginLockoutMinutes: number;
  readonly accessTokenMinutes: number;
  readonly refreshTokenDays: number;
  readonly userNameMaxLength: number;
  readonly emailMaxLength: number;
  readonly vehicleNameMaxLength: number;
  readonly registrationNumberMaxLength: number;
  readonly taxiNumberMaxLength: number;
  readonly maxSeats: number;
}
