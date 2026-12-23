import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import type { Result } from "../../domain/shared/Result.js";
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
 * Use case: SuperAdmin poistaa auton (C1). Poisto on pehmeä (C5). Esto tulevien ja kesken
 * olevien vuorojen takia (004 H8, H9) lisätään tähän speksissä 005.
 */
export class DeleteVehicle {
  constructor(private readonly deps: DeleteVehicleDeps) {}

  async execute(command: DeleteVehicleCommand): Promise<Result<void>> {
    const { unitOfWork, clock } = this.deps;
    const now = clock.now();
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    return unitOfWork.run(async ({ vehicles }) => {
      const found = await findVehicleForUpdate(vehicles, command.vehicleId);
      if (!found.ok) return found;
      found.value.markDeleted(now);
      return vehicles.save(found.value);
    });
  }
}
