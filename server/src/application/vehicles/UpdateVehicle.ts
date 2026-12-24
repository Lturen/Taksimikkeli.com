import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { checkUpload, deleteImageFile, withNewImage } from "../shared/images.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { checkNumbersFree } from "./checkNumbersFree.js";
import { findVehicleForUpdate } from "./findVehicleForUpdate.js";
import { applyImage, type VehicleInput } from "./vehicleImage.js";
import { vehicleLimits } from "./vehicleLimits.js";
import { toVehicleView, type VehicleView } from "./VehicleView.js";

/** Auton uudet tiedot. Ilman kuvaa ja `removeImage`-valintaa nykyinen kuva säilyy. */
export interface UpdateVehicleCommand extends VehicleInput {
  currentUser: CurrentUser;
  vehicleId: string;
  removeImage?: boolean;
}

/** Riippuvuudet konstruktorissa. */
export interface UpdateVehicleDeps {
  unitOfWork: UnitOfWork;
  settings: Settings;
  imageStore: ImageStore;
  logger: Logger;
}

/** Use case: SuperAdmin muokkaa auton tietoja ja kuvaa (C1, C2, C3, C8). Tila ei muutu. */
export class UpdateVehicle {
  constructor(private readonly deps: UpdateVehicleDeps) {}

  async execute(command: UpdateVehicleCommand): Promise<Result<VehicleView>> {
    const { unitOfWork, settings, imageStore } = this.deps;
    const limits = vehicleLimits(settings);
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    if (command.image) {
      const uploadable = await checkUpload(imageStore, command.image, settings.imageMaxBytes);
      if (!uploadable.ok) return uploadable;
    }

    let replaced: string | null = null;
    const result = await withNewImage(this.deps, (store) =>
      unitOfWork.run(async (repos) => {
        const { vehicles } = repos;
        const found = await findVehicleForUpdate(vehicles, command.vehicleId);
        if (!found.ok) return found;
        const vehicle = found.value;

        const updated = vehicle.updateDetails(command, limits);
        if (!updated.ok) return updated;
        const free = await checkNumbersFree(vehicles, vehicle);
        if (!free.ok) return free;

        const previous = vehicle.image?.fileName ?? null;
        const imaged = await applyImage(vehicle, command, { vehicles, store, limits });
        if (!imaged.ok) return imaged;

        const saved = await vehicles.save(vehicle);
        if (!saved.ok) return saved;
        if (previous !== vehicle.image?.fileName) replaced = previous;
        return ok(await toVehicleView(repos, vehicle, command.currentUser));
      }),
    );
    // Vanha tiedosto vasta, kun muutos on tallessa (B7).
    if (result.ok) await deleteImageFile(this.deps, replaced);
    return result;
  }
}
