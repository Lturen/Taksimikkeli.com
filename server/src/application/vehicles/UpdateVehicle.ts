import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { VehicleDetails } from "../../domain/vehicles/Vehicle.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { checkNumbersFree } from "./checkNumbersFree.js";
import { findVehicleForUpdate } from "./findVehicleForUpdate.js";
import { vehicleLimits } from "./vehicleLimits.js";
import { toVehicleView, type VehicleView } from "./VehicleView.js";

/** Auton uudet tiedot. */
export interface UpdateVehicleCommand extends VehicleDetails {
  currentUser: CurrentUser;
  vehicleId: string;
}

/** Riippuvuudet konstruktorissa. */
export interface UpdateVehicleDeps {
  unitOfWork: UnitOfWork;
  settings: Settings;
}

/** Use case: SuperAdmin muokkaa auton tietoja (C1, C2, C3). Tila ei muutu. */
export class UpdateVehicle {
  constructor(private readonly deps: UpdateVehicleDeps) {}

  async execute(command: UpdateVehicleCommand): Promise<Result<VehicleView>> {
    const { unitOfWork, settings } = this.deps;
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    return unitOfWork.run(async (repos) => {
      const { vehicles } = repos;
      const found = await findVehicleForUpdate(vehicles, command.vehicleId);
      if (!found.ok) return found;
      const vehicle = found.value;

      const updated = vehicle.updateDetails(command, vehicleLimits(settings));
      if (!updated.ok) return updated;
      const free = await checkNumbersFree(vehicles, vehicle);
      if (!free.ok) return free;

      const saved = await vehicles.save(vehicle);
      return saved.ok ? ok(await toVehicleView(repos, vehicle, command.currentUser)) : saved;
    });
  }
}
