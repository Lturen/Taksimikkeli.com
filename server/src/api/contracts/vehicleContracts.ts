import { z } from "zod";
import type { VehicleView } from "../../application/vehicles/VehicleView.js";

/** POST /api/vehicles ja PUT /api/vehicles/{id}. Rajat tarkistaa Domain (kielto 2). */
export const vehicleRequestSchema = z.object({
  name: z.string(),
  registrationNumber: z.string(),
  taxiNumber: z.string(),
  seats: z.number(),
});

/** PUT /api/vehicles/{id}/status */
export const vehicleStatusRequestSchema = z.object({ status: z.enum(["InUse", "InService"]) });

/** Vehicle (rajapinta.md). Kenttä `notes` lisätään speksissä 011. */
export interface VehicleResponse {
  id: string;
  name: string;
  registrationNumber: string;
  taxiNumber: string;
  seats: number;
  status: "InUse" | "InService";
}

/** Muuttaa use casen näkymän vastauksen muotoon. */
export function toVehicleResponse(vehicle: VehicleView): VehicleResponse {
  return {
    id: vehicle.id,
    name: vehicle.name,
    registrationNumber: vehicle.registrationNumber,
    taxiNumber: vehicle.taxiNumber,
    seats: vehicle.seats,
    status: vehicle.status,
  };
}
