import { TZDate } from "@date-fns/tz";
import { addDays, addMonths, format } from "date-fns";
import type { LocalTime } from "../../../src/domain/ports/LocalTime.js";

const ZONE = "Europe/Helsinki";

/** Suomen aika testeihin. Laskee samoin kuin toteutus, mutta aikavyöhyke on kiinteä. */
export const helsinkiTime: LocalTime = {
  startOfDay: (date) => new Date(new TZDate(`${date}T00:00:00`, ZONE).getTime()),
  dateOf: (instant) => format(new TZDate(instant, ZONE), "yyyy-MM-dd"),
  addDays: (date, days) =>
    format(addDays(new TZDate(`${date}T00:00:00`, ZONE), days), "yyyy-MM-dd"),
  addMonths: (instant, months) => new Date(addMonths(new TZDate(instant, ZONE), months).getTime()),
};
