import { z } from "zod";
import type { VehicleView } from "../../application/vehicles/VehicleView.js";
import { toNoteResponse } from "./noteContracts.js";

/** POST /api/vehicles ja PUT /api/vehicles/{id}. Rajat tarkistaa Domain (kielto 2). */
export const vehicleRequestSchema = z.object({
  name: z.string(),
  registrationNumber: z.string(),
  taxiNumber: z.string(),
  seats: z.number(),
});

/** PUT /api/vehicles/{id}/status */
export const vehicleStatusRequestSchema = z.object({ status: z.enum(["InUse", "InService"]) });

/** Vehicle (rajapinta.md). */
export function toVehicleResponse(vehicle: VehicleView, timeZone: string) {
  return {
    id: vehicle.id,
    name: vehicle.name,
    registrationNumber: vehicle.registrationNumber,
    taxiNumber: vehicle.taxiNumber,
    seats: vehicle.seats,
    status: vehicle.status,
    notes: vehicle.notes.map((note) => toNoteResponse(note, timeZone)),
  };
}
