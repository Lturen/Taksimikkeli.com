import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { byName } from "../shared/byName.js";
import { toVehicleView, type VehicleView } from "./VehicleView.js";

/** Riippuvuudet konstruktorissa. */
export interface ListVehiclesDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: autolista kaikille kirjautuneille nimen mukaan, ilman poistettuja (004 O3, O4). */
export class ListVehicles {
  constructor(private readonly deps: ListVehiclesDeps) {}

  async execute(): Promise<Result<VehicleView[]>> {
    const vehicles = await this.deps.unitOfWork.run((repos) => repos.vehicles.listActive());
    return ok(vehicles.sort(byName).map(toVehicleView));
  }
}
