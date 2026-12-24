import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { toServiceView, type ServiceView } from "./ServiceView.js";

/** Riippuvuudet konstruktorissa. */
export interface ListServicesDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: hallintalista SuperAdminille, myös piilotetut (007 O7). */
export class ListServices {
  constructor(private readonly deps: ListServicesDeps) {}

  async execute(command: { currentUser: CurrentUser }): Promise<Result<ServiceView[]>> {
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    const services = await this.deps.unitOfWork.run((repos) => repos.services.listInOrder());
    return ok(services.map(toServiceView));
  }
}
