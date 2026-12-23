import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";

/** Hetki ISO 8601 -muodossa annetun aikavyöhykkeen siirtymällä, esim. 2027-01-05T10:15:00+02:00 (rajapinta.md, Ajat). */
export function formatDateTime(date: Date, timeZone: string): string {
  return format(new TZDate(date, timeZone), "yyyy-MM-dd'T'HH:mm:ssXXX");
}
