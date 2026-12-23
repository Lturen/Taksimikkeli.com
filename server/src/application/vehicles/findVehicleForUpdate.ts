import type { VehicleRepository } from "../../domain/ports/VehicleRepository.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import type { Vehicle } from "../../domain/vehicles/Vehicle.js";

/** Hakee auton muutettavaksi. Tuntematon tai poistettu auto hylätään (004 H10). */
export async function findVehicleForUpdate(
  vehicles: VehicleRepository,
  vehicleId: string,
): Promise<Result<Vehicle>> {
  const vehicle = await vehicles.findByIdForUpdate(vehicleId);
  return vehicle === null || vehicle.isDeleted
    ? fail(ruleViolation("VEHICLE_NOT_FOUND", "Autoa ei löydy."))
    : ok(vehicle);
}
