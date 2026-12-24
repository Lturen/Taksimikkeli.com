import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { Vehicle } from "../../domain/vehicles/Vehicle.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { checkUpload, withNewImage } from "../shared/images.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { checkNumbersFree } from "./checkNumbersFree.js";
import { applyImage, type VehicleInput } from "./vehicleImage.js";
import { vehicleLimits } from "./vehicleLimits.js";
import { toVehicleView, type VehicleView } from "./VehicleView.js";

/** Uuden auton tiedot. */
export interface CreateVehicleCommand extends VehicleInput {
  currentUser: CurrentUser;
}

/** Riippuvuudet konstruktorissa. */
export interface CreateVehicleDeps {
  unitOfWork: UnitOfWork;
  settings: Settings;
  imageStore: ImageStore;
  logger: Logger;
}

/** Use case: SuperAdmin lisää auton ja halutessaan kuvan (C1, C2, C3, C8). */
export class CreateVehicle {
  constructor(private readonly deps: CreateVehicleDeps) {}

  async execute(command: CreateVehicleCommand): Promise<Result<VehicleView>> {
    const { unitOfWork, settings, imageStore } = this.deps;
    const limits = vehicleLimits(settings);
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    if (command.image) {
      const uploadable = await checkUpload(imageStore, command.image, settings.imageMaxBytes);
      if (!uploadable.ok) return uploadable;
    }

    return withNewImage(this.deps, (store) =>
      unitOfWork.run(async (repos) => {
        const { vehicles } = repos;
        const vehicle = Vehicle.create(
          {
            id: vehicles.nextId(),
            name: command.name,
            registrationNumber: command.registrationNumber,
            taxiNumber: command.taxiNumber,
            seats: command.seats,
          },
          limits,
        );
        if (!vehicle.ok) return vehicle;

        const free = await checkNumbersFree(vehicles, vehicle.value);
        if (!free.ok) return free;
        const imaged = await applyImage(vehicle.value, command, { vehicles, store, limits });
        if (!imaged.ok) return imaged;

        const added = await vehicles.add(vehicle.value); // H7: rinnakkainen lisäys
        return added.ok
          ? ok(await toVehicleView(repos, vehicle.value, command.currentUser))
          : added;
      }),
    );
  }
}
