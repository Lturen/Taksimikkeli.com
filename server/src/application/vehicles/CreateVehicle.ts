import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { Vehicle, type VehicleDetails } from "../../domain/vehicles/Vehicle.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { checkNumbersFree } from "./checkNumbersFree.js";
import { vehicleLimits } from "./vehicleLimits.js";
import { toVehicleView, type VehicleView } from "./VehicleView.js";

/** Uuden auton tiedot. */
export interface CreateVehicleCommand extends VehicleDetails {
  currentUser: CurrentUser;
}

/** Riippuvuudet konstruktorissa. */
export interface CreateVehicleDeps {
  unitOfWork: UnitOfWork;
  settings: Settings;
}

/** Use case: SuperAdmin lisää auton (C1, C2, C3). */
export class CreateVehicle {
  constructor(private readonly deps: CreateVehicleDeps) {}

  async execute(command: CreateVehicleCommand): Promise<Result<VehicleView>> {
    const { unitOfWork, settings } = this.deps;
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    return unitOfWork.run(async (repos) => {
      const { vehicles } = repos;
      const vehicle = Vehicle.create(
        {
          id: vehicles.nextId(),
          name: command.name,
          registrationNumber: command.registrationNumber,
          taxiNumber: command.taxiNumber,
          seats: command.seats,
        },
        vehicleLimits(settings),
      );
      if (!vehicle.ok) return vehicle;

      const free = await checkNumbersFree(vehicles, vehicle.value);
      if (!free.ok) return free;
      const added = await vehicles.add(vehicle.value); // H7: rinnakkainen lisäys
      return added.ok ? ok(await toVehicleView(repos, vehicle.value, command.currentUser)) : added;
    });
  }
}
