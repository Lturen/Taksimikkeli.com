import { useTranslation } from "react-i18next";
import type { Shift } from "../api/types";
import { DAY_MINUTES, placeShifts } from "./dayLanes";
import styles from "./DayTimeline.module.css";
import { Time } from "./Time";

const LABELLED_HOURS = Array.from({ length: 13 }, (_, index) => index * 2);
/** Tätä lyhyemmän vuoron palkkiin mahtuu yksi rivi. */
const ONE_LINE_MINUTES = 90;
const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

/** Vuoron tietojen ankkuri. Yön yli jatkuva vuoro on kahdessa päivässä, joten päivä on mukana. */
export const shiftAnchor = (date: string, shiftId: string) => `vuoro-${date}-${shiftId}`;

interface Props {
  date: string;
  shifts: Shift[];
  isActive: (shift: Shift) => boolean;
}

/** Vuorokauden aikajana 00–24: vuorot palkkeina kellonaikojen kohdalla (ui.md, Kalenteri; A120). */
export function DayTimeline({ date, shifts, isActive }: Props) {
  const { t, i18n } = useTranslation();
  // Kuten vuorojen ajat: suomeksi 6.00, englanniksi 06:00.
  const hourDigits = i18n.language === "en" ? 2 : 1;
  return (
    <div className={styles.timeline}>
      <div aria-hidden="true">
        {LABELLED_HOURS.map((hour) => (
          <div key={hour} className={styles.hour} style={{ top: percent(hour, 24) }}>
            <span>{t("calendar.hour", { hour: String(hour).padStart(hourDigits, "0") })}</span>
          </div>
        ))}
      </div>
      <ul className={styles.shifts} aria-label={t("calendar.timeline")}>
        {placeShifts(shifts, date).map(({ shift, start, end, lane, lanes }) => {
          const state = shift.vehicleInService
            ? styles.warning
            : isActive(shift)
              ? styles.active
              : "";
          const short = end - start < ONE_LINE_MINUTES ? styles.short : "";
          return (
            <li
              key={shift.id}
              style={{
                top: percent(start, DAY_MINUTES),
                height: percent(Math.max(end - start, 0), DAY_MINUTES),
                left: percent(lane, lanes),
                width: percent(1, lanes),
              }}
            >
              <a
                className={`${styles.block} ${state} ${short}`}
                href={`#${shiftAnchor(date, shift.id)}`}
              >
                <span className={styles.time}>
                  <Time value={shift.startsAt} style="time" />–
                  <Time value={shift.endsAt} style="time" />
                </span>
                <span>{shift.driver.name}</span>
                <span>{shift.vehicle.name}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
