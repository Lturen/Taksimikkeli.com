import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { Vehicle } from "../../domain/vehicles/Vehicle.js";
import { byName } from "../shared/byName.js";

/** Kaluston kortti sivustolla: ei rekisterinumeroa, tilaa eikä tunnistetta (C7, rajapinta.md). */
export interface FleetCard {
  name: string;
  seats: number;
  taxiNumber: string;
}

/** Riippuvuudet konstruktorissa. */
export interface GetFleetDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: sivuston kalusto. Huollossa oleva auto näkyy normaalisti, poistettu ei (C7, A64). */
export class GetFleet {
  constructor(private readonly deps: GetFleetDeps) {}

  async execute(): Promise<Result<FleetCard[]>> {
    const vehicles = await this.deps.unitOfWork.run((repos) => repos.vehicles.listActive());
    return ok(toFleetCards(vehicles));
  }
}

/** Kaluston kortit nimen mukaan. */
export function toFleetCards(vehicles: readonly Vehicle[]): FleetCard[] {
  return [...vehicles]
    .sort(byName)
    .map(({ name, seats, taxiNumber }) => ({ name, seats, taxiNumber }));
}
