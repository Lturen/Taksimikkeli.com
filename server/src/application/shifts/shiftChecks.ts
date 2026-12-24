import type { ShiftRepository } from "../../domain/ports/ShiftRepository.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import type { Shift } from "../../domain/shifts/Shift.js";
import { driverOnShift, vehicleOnShift } from "../../domain/shifts/shiftViolations.js";
import type { User } from "../../domain/users/User.js";
import type { Vehicle } from "../../domain/vehicles/Vehicle.js";

/** Vuoron syötetyt tiedot lisättäessä ja muokattaessa. */
export interface ShiftInput {
  driverId: string;
  vehicleId: string;
  startsAt: Date;
  endsAt: Date;
  info?: string | null;
}

/** Kuljettaja ja auto ovat olemassa eivätkä poistettuja, ja auto on Käytössä (V4, C4). */
export function checkAssignable(driver: User | null, vehicle: Vehicle | null): Result<void> {
  if (driver === null || driver.isDeleted) {
    return referenceNotFound("driverId", "Kuljettajaa ei löydy.");
  }
  if (vehicle === null || vehicle.isDeleted) {
    return referenceNotFound("vehicleId", "Autoa ei löydy.");
  }
  if (vehicle.status === "InService") {
    return fail(ruleViolation("VEHICLE_IN_SERVICE", "Auto on huollossa."));
  }
  return ok(undefined);
}

/** Autolla ja kuljettajalla ei ole toista päällekkäistä vuoroa (V2, V3). */
export async function checkNoOverlap(shifts: ShiftRepository, shift: Shift): Promise<Result<void>> {
  const { id, vehicleId, driverId, range } = shift;
  if ((await shifts.findOverlappingForVehicle(vehicleId, range, id)).length > 0) {
    return fail(vehicleOnShift());
  }
  if ((await shifts.findOverlappingForDriver(driverId, range, id)).length > 0) {
    return fail(driverOnShift());
  }
  return ok(undefined);
}

/** Hylkäys: vuoroa ei ole (005 H19). */
export function shiftNotFound(): Result<never> {
  return fail(ruleViolation("SHIFT_NOT_FOUND", "Vuoroa ei löydy."));
}

function referenceNotFound(field: string, message: string): Result<never> {
  return fail(ruleViolation("REFERENCE_NOT_FOUND", message, { field }));
}
