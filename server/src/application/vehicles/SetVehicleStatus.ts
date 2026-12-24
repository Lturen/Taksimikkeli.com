import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { VehicleStatus } from "../../domain/vehicles/VehicleStatus.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { findVehicleForUpdate } from "./findVehicleForUpdate.js";
import { toVehicleView, type VehicleView } from "./VehicleView.js";

/** Auton uusi tila. */
export interface SetVehicleStatusCommand {
  currentUser: CurrentUser;
  vehicleId: string;
  status: VehicleStatus;
}

/** Riippuvuudet konstruktorissa. */
export interface SetVehicleStatusDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: SuperAdmin siirtää auton huoltoon tai takaisin käyttöön (C1). Vuoroihin ei kosketa (C4). */
export class SetVehicleStatus {
  constructor(private readonly deps: SetVehicleStatusDeps) {}

  async execute(command: SetVehicleStatusCommand): Promise<Result<VehicleView>> {
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    return this.deps.unitOfWork.run(async (repos) => {
      const { vehicles } = repos;
      const found = await findVehicleForUpdate(vehicles, command.vehicleId);
      if (!found.ok) return found;

      found.value.changeStatus(command.status);
      const saved = await vehicles.save(found.value);
      return saved.ok ? ok(await toVehicleView(repos, found.value, command.currentUser)) : saved;
    });
  }
}
