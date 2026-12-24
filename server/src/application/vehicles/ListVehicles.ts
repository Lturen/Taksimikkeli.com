import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { byName } from "../shared/byName.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { toVehicleViews, type VehicleView } from "./VehicleView.js";

/** Riippuvuudet konstruktorissa. */
export interface ListVehiclesDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: autolista kaikille kirjautuneille nimen mukaan, ilman poistettuja (004 O3, O4). */
export class ListVehicles {
  constructor(private readonly deps: ListVehiclesDeps) {}

  async execute(command: { currentUser: CurrentUser }): Promise<Result<VehicleView[]>> {
    return this.deps.unitOfWork.run(async (repos) => {
      const vehicles = (await repos.vehicles.listActive()).sort(byName);
      return ok(await toVehicleViews(repos, vehicles, command.currentUser));
    });
  }
}
