import { z } from "zod";
import type { VehicleView } from "../../application/vehicles/VehicleView.js";
import { localizedTextSchema, toLocalizedText } from "./localizedContracts.js";
import { toNoteResponse } from "./noteContracts.js";

/** Lomakkeen `data`: POST /api/vehicles. Rajat tarkistaa Domain (kielto 2). */
export const createVehicleSchema = z.object({
  name: z.string(),
  registrationNumber: z.string(),
  taxiNumber: z.string(),
  seats: z.number(),
  imageAlt: localizedTextSchema.nullish().transform((value) => value ?? null),
});

/** Lomakkeen `data`: PUT /api/vehicles/{id}. */
export const updateVehicleSchema = createVehicleSchema.extend({
  removeImage: z.boolean().default(false),
});

/** PUT /api/vehicles/{id}/status */
export const vehicleStatusRequestSchema = z.object({ status: z.enum(["InUse", "InService"]) });

/** Vehicle (rajapinta.md). */
export function toVehicleResponse(vehicle: VehicleView, timeZone: string) {
  const { image } = vehicle;
  return {
    id: vehicle.id,
    name: vehicle.name,
    registrationNumber: vehicle.registrationNumber,
    taxiNumber: vehicle.taxiNumber,
    seats: vehicle.seats,
    status: vehicle.status,
    image: image && { ...image, alt: image.alt && toLocalizedText(image.alt) },
    notes: vehicle.notes.map((note) => toNoteResponse(note, timeZone)),
  };
}
