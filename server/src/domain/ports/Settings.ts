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
  readonly shiftMaxHours: number;
  readonly shiftInfoMaxLength: number;
  readonly calendarMaxRangeDays: number;
  readonly noteMaxLength: number;
  readonly notesPageSize: number;
  readonly blogTitleMaxLength: number;
  readonly blogContentMaxLength: number;
  readonly blogPageSize: number;
  readonly serviceTitleMaxLength: number;
  readonly serviceDescriptionMaxLength: number;
  readonly announcementTitleMaxLength: number;
  readonly announcementContentMaxLength: number;
  readonly announcementsOnHomePage: number;
  readonly imageMaxBytes: number;
  readonly imageAltMaxLength: number;
  readonly pickupMinHoursAhead: number;
  readonly pickupMaxMonthsAhead: number;
  readonly rideOrderNameMaxLength: number;
  readonly rideOrderPhoneMinLength: number;
  readonly rideOrderPhoneMaxLength: number;
  readonly rideOrderAddressMaxLength: number;
  readonly rideOrderDetailsMaxLength: number;
  readonly rideOrderMessageMaxLength: number;
  readonly rideOrdersPerIpPerHour: number;
  readonly rideOrderRetentionMonths: number;
  /** Yrityksen nimi blogipostauksessa, kun kirjoittaja ei näytä omaa nimeään (B10). */
  readonly companyName: string;
}
