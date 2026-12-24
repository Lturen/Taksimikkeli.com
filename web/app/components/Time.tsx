import { formatDate, type DateStyle } from "../i18n/dates";
import { useLanguage } from "../i18n/language";

/** Hetki tai päivä Suomen aikana sivun kielen muodossa. */
export function Time({ value, style = "dateTime" }: { value: string; style?: DateStyle }) {
  return <time dateTime={value}>{formatDate(useLanguage(), value, style)}</time>;
}
