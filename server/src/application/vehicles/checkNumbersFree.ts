import type { VehicleRepository } from "../../domain/ports/VehicleRepository.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import type { Vehicle } from "../../domain/vehicles/Vehicle.js";
import {
  registrationNumberTaken,
  taxiNumberTaken,
} from "../../domain/vehicles/vehicleViolations.js";

/** Rekisterinumero ja autonumero eivät saa olla toisella autolla, jota ei ole poistettu (C3). */
export async function checkNumbersFree(
  vehicles: VehicleRepository,
  vehicle: Vehicle,
): Promise<Result<void>> {
  const sameRegistration = await vehicles.findActiveByRegistrationNumber(
    vehicle.registrationNumber,
  );
  if (sameRegistration !== null && sameRegistration.id !== vehicle.id) {
    return fail(registrationNumberTaken()); // H6
  }
  const sameTaxiNumber = await vehicles.findActiveByTaxiNumber(vehicle.taxiNumber);
  if (sameTaxiNumber !== null && sameTaxiNumber.id !== vehicle.id) {
    return fail(taxiNumberTaken()); // H12
  }
  return ok(undefined);
}
