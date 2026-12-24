import { apiFetch, query } from "./client";
import type { Calendar, Shift } from "./types";

/** Vuorot ja kalenteri (005). */

export interface ShiftInput {
  driverId: string;
  vehicleId: string;
  startsAt: string;
  endsAt: string;
  info?: string;
}

export const getCalendar = (from: string, to: string) =>
  apiFetch<Calendar>(`/api/calendar${query({ from, to })}`);

export const createShift = (body: ShiftInput) =>
  apiFetch<Shift>("/api/shifts", { method: "POST", body });

export const updateShift = (id: string, body: ShiftInput) =>
  apiFetch<Shift>(`/api/shifts/${id}`, { method: "PUT", body });

export const deleteShift = (id: string) =>
  apiFetch<void>(`/api/shifts/${id}`, { method: "DELETE" });
