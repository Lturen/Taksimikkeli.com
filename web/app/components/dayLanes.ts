import type { Shift } from "../api/types";
import { toInputs } from "../i18n/dates";

export const DAY_MINUTES = 24 * 60;

/** Vuoron paikka päivän aikajanalla: minuutit vuorokauden alusta ja kaista. */
export interface PlacedShift {
  shift: Shift;
  start: number;
  end: number;
  lane: number;
  /** Montako kaistaa samanaikaiset vuorot tarvitsevat. */
  lanes: number;
}

/** Kellonaika minuutteina. Toiselle päivälle osuva aika rajataan päivän alkuun tai loppuun. */
function minuteOfDay(iso: string, date: string): number {
  const at = toInputs(iso);
  if (at.date !== date) return at.date < date ? 0 : DAY_MINUTES;
  const [hours = 0, minutes = 0] = at.time.split(":").map(Number);
  return hours * 60 + minutes;
}

/** Sijoittaa päivän vuorot niin, että samanaikaiset ovat vierekkäin (005 O4, A120). */
export function placeShifts(shifts: readonly Shift[], date: string): PlacedShift[] {
  const placed = shifts
    .map((shift) => ({
      shift,
      start: minuteOfDay(shift.startsAt, date),
      end: minuteOfDay(shift.endsAt, date),
      lane: 0,
      lanes: 1,
    }))
    .sort((a, b) => a.start - b.start || a.end - b.end);

  let group: PlacedShift[] = [];
  let laneEnds: number[] = [];
  for (const item of placed) {
    if (laneEnds.every((end) => end <= item.start)) {
      group = [];
      laneEnds = [];
    }
    const free = laneEnds.findIndex((end) => end <= item.start);
    item.lane = free === -1 ? laneEnds.length : free;
    laneEnds[item.lane] = item.end;
    group.push(item);
    for (const member of group) member.lanes = laneEnds.length;
  }
  return placed;
}
