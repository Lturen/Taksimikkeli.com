import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { deleteImageFile } from "../shared/images.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { serviceNotFound } from "./serviceRules.js";

/** Riippuvuudet konstruktorissa. */
export interface DeleteServiceDeps {
  unitOfWork: UnitOfWork;
  imageStore: ImageStore;
  logger: Logger;
}

/** Use case: SuperAdmin poistaa palvelun ja sen kuvan lopullisesti (P2, B7, 007 O3). */
export class DeleteService {
  constructor(private readonly deps: DeleteServiceDeps) {}

  async execute(command: { currentUser: CurrentUser; serviceId: string }): Promise<Result<void>> {
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    const deleted = await this.deps.unitOfWork.run(
      async ({ services }): Promise<Result<string | null>> => {
        const service = await services.findByIdForUpdate(command.serviceId);
        if (service === null) return serviceNotFound();
        await services.delete(service.id);
        return ok(service.image?.fileName ?? null);
      },
    );
    if (!deleted.ok) return deleted;
    await deleteImageFile(this.deps, deleted.value);
    return ok(undefined);
  }
}
