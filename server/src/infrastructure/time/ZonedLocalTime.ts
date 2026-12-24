import { TZDate } from "@date-fns/tz";
import { addDays, addMonths, format } from "date-fns";
import type { LocalTime } from "../../domain/ports/LocalTime.js";

/** Paikallinen aika annetulla aikavyöhykkeellä (TIME_ZONE, A86, A110). Ei riipu koneen ajasta. */
export class ZonedLocalTime implements LocalTime {
  constructor(private readonly timeZone: string) {}

  startOfDay(date: string): Date {
    return new Date(this.midnight(date).getTime());
  }

  dateOf(instant: Date): string {
    return format(new TZDate(instant, this.timeZone), "yyyy-MM-dd");
  }

  addDays(date: string, days: number): string {
    return format(addDays(this.midnight(date), days), "yyyy-MM-dd");
  }

  addMonths(instant: Date, months: number): Date {
    return new Date(addMonths(new TZDate(instant, this.timeZone), months).getTime());
  }

  /** Osina, koska TZDate tulkitsisi merkkijonon koneen omalla aikavyöhykkeellä. */
  private midnight(date: string): TZDate {
    const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
    return new TZDate(year, month - 1, day, this.timeZone);
  }
}
