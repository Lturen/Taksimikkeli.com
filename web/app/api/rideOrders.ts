import { apiFetch } from "./client";
import type { Language, RideOrder } from "./types";

/** Kyytitilaukset (009). Selain lähettää lomakkeen suoraan API:lle (kielto 5). */

export interface RideOrderInput {
  name: string;
  phone: string;
  email: string;
  pickupAddress: string;
  destination: string;
  pickupTime: string;
  passengers: number;
  vehicleId?: string;
  details?: string;
  consent: boolean;
  language: Language;
}

export type Decision = "accept" | "reject";

export const sendRideOrder = (body: RideOrderInput) =>
  apiFetch<{ status: "New" }>("/api/ride-orders", { method: "POST", body });

export const listRideOrders = () => apiFetch<RideOrder[]>("/api/ride-orders");

export const getRideOrder = (id: string) =>
  apiFetch<RideOrder>(`/api/ride-orders/${encodeURIComponent(id)}`);

export const decideRideOrder = (id: string, decision: Decision, message?: string) =>
  apiFetch<{ rideOrder: RideOrder; emailSent: boolean }>(
    `/api/ride-orders/${encodeURIComponent(id)}/${decision}`,
    { method: "POST", body: message ? { message } : {} },
  );
