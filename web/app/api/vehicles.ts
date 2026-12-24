import { apiFetch, multipart } from "./client";
import type { LocalizedText, OnDuty, Vehicle, VehicleStatus } from "./types";

/** Autot (004, 005 A15). */

export interface VehicleInput {
  name: string;
  registrationNumber: string;
  taxiNumber: string;
  seats: number;
  imageAlt?: LocalizedText;
  removeImage?: boolean;
}

export const listVehicles = () => apiFetch<Vehicle[]>("/api/vehicles");

export const listOnDuty = () => apiFetch<OnDuty>("/api/vehicles/on-duty");

export const createVehicle = (input: VehicleInput, image: File | null) =>
  apiFetch<Vehicle>("/api/vehicles", { method: "POST", body: multipart(input, image) });

export const updateVehicle = (id: string, input: VehicleInput, image: File | null) =>
  apiFetch<Vehicle>(`/api/vehicles/${id}`, { method: "PUT", body: multipart(input, image) });

export const setVehicleStatus = (id: string, status: VehicleStatus) =>
  apiFetch<Vehicle>(`/api/vehicles/${id}/status`, { method: "PUT", body: { status } });

export const deleteVehicle = (id: string) =>
  apiFetch<void>(`/api/vehicles/${id}`, { method: "DELETE" });
