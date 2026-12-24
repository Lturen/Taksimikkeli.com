import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import type { Shift } from "../../domain/shifts/Shift.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { deleteImageFile } from "../shared/images.js";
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
  imageStore: ImageStore;
  logger: Logger;
}

/**
 * Use case: SuperAdmin poistaa auton (C1). Poisto on pehmeä, ja tuleva tai
 * kesken oleva vuoro estää sen (C5). Kuva poistetaan lopullisesti (C8). Auton rivi on varattu, joten vuoroa ei voi lisätä samalla.
 */
export class DeleteVehicle {
  constructor(private readonly deps: DeleteVehicleDeps) {}

  async execute(command: DeleteVehicleCommand): Promise<Result<void>> {
    const { unitOfWork, clock } = this.deps;
    const now = clock.now();
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    const deleted = await unitOfWork.run(
      async ({ vehicles, shifts }): Promise<Result<string | null>> => {
        const found = await findVehicleForUpdate(vehicles, command.vehicleId);
        if (!found.ok) return found;
        const noShifts = checkNoShifts(
          await shifts.listNotEndedForVehicle(found.value.id, now),
          now,
        );
        if (!noShifts.ok) return noShifts;
        const image = found.value.image?.fileName ?? null;
        found.value.markDeleted(now);
        const saved = await vehicles.save(found.value);
        return saved.ok ? ok(image) : saved;
      },
    );
    if (!deleted.ok) return deleted;
    await deleteImageFile(this.deps, deleted.value);
    return ok(undefined);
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
