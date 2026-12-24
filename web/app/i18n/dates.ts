import { TZDate } from "@date-fns/tz";
import { addDays as plusDays, format, startOfISOWeek } from "date-fns";
import { enGB, fi } from "date-fns/locale";
import type { Language } from "../api/types";

/** Ajat ja päivät aina Suomen aikana, kävijän koneen aikavyöhykkeestä riippumatta (ui.md, Kielet). */

const ZONE = "Europe/Helsinki";
const ISO_DATE = "yyyy-MM-dd";

const FORMATS = {
  fi: {
    dateTime: "EEEEEE d.M.yyyy 'klo' H.mm",
    date: "d.M.yyyy",
    day: "EEEEEE d.M.",
    short: "EEEEEE d.M. 'klo' H.mm",
    time: "H.mm",
  },
  en: {
    dateTime: "EEE d MMM yyyy, HH:mm",
    date: "d MMM yyyy",
    day: "EEE d MMM",
    short: "EEE d MMM, HH:mm",
    time: "HH:mm",
  },
} as const;

export type DateStyle = keyof (typeof FORMATS)["fi"];

const instant = (iso: string) => new TZDate(iso, ZONE);

/** Päivä `YYYY-MM-DD` Suomen keskiyönä. */
function midnight(date: string): TZDate {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return new TZDate(year, month - 1, day, ZONE);
}

/** Hetki (ISO) tai päivä (`YYYY-MM-DD`) sivun kielen muodossa. */
export function formatDate(lang: Language, value: string, style: DateStyle): string {
  const date = value.includes("T") ? instant(value) : midnight(value);
  return format(date, FORMATS[lang][style], { locale: lang === "fi" ? fi : enGB });
}

export const today = (): string => format(TZDate.tz(ZONE), ISO_DATE);

export const isDate = (value: string | null): value is string =>
  value !== null && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(midnight(value).getTime());

export const addDays = (date: string, days: number): string =>
  format(plusDays(midnight(date), days), ISO_DATE);

/** Viikon päivät maanantaista sunnuntaihin (A102). */
export function weekOf(date: string): string[] {
  const monday = format(startOfISOWeek(midnight(date)), ISO_DATE);
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Hetki päivä- ja kellonaikakenttiin Suomen aikana. */
export function toInputs(iso?: string | null): { date: string; time: string } {
  if (!iso) return { date: "", time: "" };
  const at = instant(iso);
  return { date: format(at, ISO_DATE), time: format(at, "HH:mm") };
}

/** Nykyhetki kenttiin minuutin tarkkuudella. */
export const nowInputs = () => toInputs(new Date().toISOString());

/** Päivä- ja kellonaikakentän arvo hetkeksi API:lle, esim. `2027-01-05T08:00:00+02:00`. */
export function fromInputs(date: string, time: string): string {
  const [hours = 0, minutes = 0] = time.split(":").map(Number);
  const at = midnight(date);
  at.setHours(hours, minutes);
  return format(at, "yyyy-MM-dd'T'HH:mm:ssxxx");
}

/** Osuuko aikaväli päivälle. Keskiyöhön päättyvä vuoro ei ole enää seuraavassa päivässä (V8). */
export function coversDay(startsAt: string, endsAt: string, date: string): boolean {
  return (
    instant(startsAt).getTime() < midnight(addDays(date, 1)).getTime() &&
    instant(endsAt).getTime() > midnight(date).getTime()
  );
}
