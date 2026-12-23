/**
 * Portti: Suomen aika (Europe/Helsinki). Domain ja Application eivät importtaa paketteja (kielto 3),
 * joten kesäajan ja kalenteripäivien laskenta (`date-fns`, A86) on Infrastructuressa (A110).
 */
export interface LocalTime {
  /** Päivän `YYYY-MM-DD` ensimmäinen hetki. */
  startOfDay(date: string): Date;
  /** Hetken päivä muodossa `YYYY-MM-DD`. */
  dateOf(instant: Date): string;
  /** Päivä, joka on `days` päivää myöhemmin (negatiivinen = aiemmin). */
  addDays(date: string, days: number): string;
  /** Sama kellonaika `months` kalenterikuukauden päästä (negatiivinen = aiemmin; R2, R10). */
  addMonths(instant: Date, months: number): Date;
}
