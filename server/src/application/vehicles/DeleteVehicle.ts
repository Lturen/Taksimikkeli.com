import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import type { Shift } from "../../domain/shifts/Shift.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { findVehicleForUpdate } from "./findVehicleForUpdate.js";

/** Poistettava auto. */
export interface DeleteVehicleCommand {
  currentUser: CurrentUser;
  vehicleId: string;
}

/** Riippuvuudet konstruktorissa. */
export interface DeleteVehicleDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
}

/**
 * Use case: SuperAdmin poistaa auton (C1). Poisto on pehmeä, ja tuleva tai
 * kesken oleva vuoro estää sen (C5). Auton rivi on varattu, joten vuoroa ei voi lisätä samalla.
 */
export class DeleteVehicle {
  constructor(private readonly deps: DeleteVehicleDeps) {}

  async execute(command: DeleteVehicleCommand): Promise<Result<void>> {
    const { unitOfWork, clock } = this.deps;
    const now = clock.now();
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    return unitOfWork.run(async ({ vehicles, shifts }) => {
      const found = await findVehicleForUpdate(vehicles, command.vehicleId);
      if (!found.ok) return found;
      const noShifts = checkNoShifts(await shifts.listNotEndedForVehicle(found.value.id, now), now);
      if (!noShifts.ok) return noShifts;
      found.value.markDeleted(now);
      return vehicles.save(found.value);
    });
  }
}

/** Hylkää, jos vuoro on kesken (004 H9) tai tulossa (004 H8). */
function checkNoShifts(shifts: readonly Shift[], now: Date): Result<void> {
  if (shifts.some((shift) => shift.phaseAt(now) === "Ongoing")) {
    return fail(ruleViolation("VEHICLE_HAS_ACTIVE_SHIFT", "Autolla on vuoro kesken."));
  }
  if (shifts.length > 0) {
    return fail(ruleViolation("VEHICLE_HAS_UPCOMING_SHIFTS", "Autolla on tulevia vuoroja."));
  }
  return ok(undefined);
}
