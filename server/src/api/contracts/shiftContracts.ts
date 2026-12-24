import { z } from "zod";
import type { CalendarView } from "../../application/shifts/GetCalendar.js";
import type { VehiclesOnDutyView } from "../../application/shifts/GetVehiclesOnDuty.js";
import type { ShiftView } from "../../application/shifts/ShiftView.js";
import { formatDateTime, instantSchema } from "./dateTime.js";
import { toNoteResponse } from "./noteContracts.js";

/** POST /api/shifts ja PUT /api/shifts/{id}. Säännöt tarkistaa Domain (kielto 2). */
export const shiftRequestSchema = z.object({
  driverId: z.string(),
  vehicleId: z.string(),
  startsAt: instantSchema,
  endsAt: instantSchema,
  info: z
    .string()
    .nullish()
    .transform((value) => value ?? null),
});

/** GET /api/calendar?from=&to= */
export const calendarQuerySchema = z.object({ from: z.iso.date(), to: z.iso.date() });

/** Shift (rajapinta.md). */
export function toShiftResponse(shift: ShiftView, timeZone: string) {
  return {
    ...shift,
    startsAt: formatDateTime(shift.startsAt, timeZone),
    endsAt: formatDateTime(shift.endsAt, timeZone),
    notes: shift.notes.map((note) => toNoteResponse(note, timeZone)),
  };
}

/** Kalenterin vastaus. */
export function toCalendarResponse(calendar: CalendarView, timeZone: string) {
  return {
    from: calendar.from,
    to: calendar.to,
    shifts: calendar.shifts.map((shift) => toShiftResponse(shift, timeZone)),
    dayNotes: calendar.dayNotes.map(({ date, notes }) => ({
      date,
      notes: notes.map((note) => toNoteResponse(note, timeZone)),
    })),
  };
}

/** GET /api/vehicles/on-duty */
export function toVehiclesOnDutyResponse(view: VehiclesOnDutyView, timeZone: string) {
  return {
    at: formatDateTime(view.at, timeZone),
    onDuty: view.onDuty.map((item) => ({ ...item, endsAt: formatDateTime(item.endsAt, timeZone) })),
    inService: view.inService,
  };
}
