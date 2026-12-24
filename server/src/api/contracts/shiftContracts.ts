import { z } from "zod";
import type { CalendarView } from "../../application/shifts/GetCalendar.js";
import type { VehiclesOnDutyView } from "../../application/shifts/GetVehiclesOnDuty.js";
import type { ShiftView } from "../../application/shifts/ShiftView.js";
import { formatDateTime } from "./dateTime.js";

const instant = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

/** POST /api/shifts ja PUT /api/shifts/{id}. Säännöt tarkistaa Domain (kielto 2). */
export const shiftRequestSchema = z.object({
  driverId: z.string(),
  vehicleId: z.string(),
  startsAt: instant,
  endsAt: instant,
  info: z
    .string()
    .nullish()
    .transform((value) => value ?? null),
});

/** GET /api/calendar?from=&to= */
export const calendarQuerySchema = z.object({ from: z.iso.date(), to: z.iso.date() });

/** Shift (rajapinta.md). Muistiinpanot täytetään speksissä 011. */
export function toShiftResponse(shift: ShiftView, timeZone: string) {
  return {
    ...shift,
    startsAt: formatDateTime(shift.startsAt, timeZone),
    endsAt: formatDateTime(shift.endsAt, timeZone),
    notes: [],
  };
}

/** Kalenterin vastaus. `dayNotes` täytetään speksissä 011. */
export function toCalendarResponse(calendar: CalendarView, timeZone: string) {
  return {
    from: calendar.from,
    to: calendar.to,
    shifts: calendar.shifts.map((shift) => toShiftResponse(shift, timeZone)),
    dayNotes: [],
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
