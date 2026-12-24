import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { availableVehicles, maxPassengers } from "./rideOrderRules.js";

/** Lomakkeen valinnat. `canOrder: false` = kyyti tilataan puhelimella (009 O6). */
export interface RideOrderOptionsView {
  canOrder: boolean;
  maxPassengers: number;
  vehicles: { id: string; name: string; seats: number; taxiNumber: string }[];
}

/** Riippuvuudet konstruktorissa. */
export interface GetRideOrderOptionsDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: lomakkeen valinnat kenelle tahansa (C6, R3, 009 O5). */
export class GetRideOrderOptions {
  constructor(private readonly deps: GetRideOrderOptionsDeps) {}

  async execute(): Promise<Result<RideOrderOptionsView>> {
    const vehicles = await this.deps.unitOfWork.run((repos) => repos.vehicles.listActive());
    const available = availableVehicles(vehicles);
    return ok({
      canOrder: available.length > 0,
      maxPassengers: maxPassengers(available),
      vehicles: available.map(({ id, name, seats, taxiNumber }) => ({
        id,
        name,
        seats,
        taxiNumber,
      })),
    });
  }
}
