import type { Vehicle, VehicleDetails } from "../../domain/vehicles/Vehicle.js";
import type { VehicleStatus } from "../../domain/vehicles/VehicleStatus.js";

/** Auto hallinnan näkymässä (004 A7; rajapinta.md, Vehicle). Muistiinpanot lisätään speksissä 011. */
export interface VehicleView extends VehicleDetails {
  id: string;
  status: VehicleStatus;
}

/** Muuttaa entiteetin näkymäksi. */
export function toVehicleView(vehicle: Vehicle): VehicleView {
  return {
    id: vehicle.id,
    name: vehicle.name,
    registrationNumber: vehicle.registrationNumber,
    taxiNumber: vehicle.taxiNumber,
    seats: vehicle.seats,
    status: vehicle.status,
  };
}
