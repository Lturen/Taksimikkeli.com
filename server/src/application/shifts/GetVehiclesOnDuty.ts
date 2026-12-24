import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { Vehicle } from "../../domain/vehicles/Vehicle.js";
import { byName } from "../shared/byName.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { toShiftViews } from "./ShiftView.js";

/** Auto lyhyesti. */
export interface VehicleSummary {
  id: string;
  name: string;
  taxiNumber: string;
}

/** Autot nyt ajossa ja huollossa. */
export interface VehiclesOnDutyView {
  at: Date;
  onDuty: { vehicle: VehicleSummary; driverName: string; shiftId: string; endsAt: Date }[];
  inService: VehicleSummary[];
}

/** Riippuvuudet konstruktorissa. */
export interface GetVehiclesOnDutyDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
}

/**
 * Use case: mitkä autot ovat nyt ajossa ja kenellä, ja mitkä ovat huollossa (V6, 005 A15).
 * Kesken vuoron huoltoon siirretty auto on molemmissa listoissa (004 O6).
 */
export class GetVehiclesOnDuty {
  constructor(private readonly deps: GetVehiclesOnDutyDeps) {}

  async execute(command: { currentUser: CurrentUser }): Promise<Result<VehiclesOnDutyView>> {
    const { unitOfWork, clock } = this.deps;
    const now = clock.now();
    return unitOfWork.run(async (repos) => {
      const ongoing = await repos.shifts.listOngoing(now);
      const shifts = await toShiftViews(repos, ongoing, command.currentUser, now);
      const vehicles = await repos.vehicles.listActive();
      return ok({
        at: now,
        onDuty: shifts.map((shift) => ({
          vehicle: summary(shift.vehicle),
          driverName: shift.driver.name,
          shiftId: shift.id,
          endsAt: shift.endsAt,
        })),
        inService: vehicles
          .filter((v) => v.status === "InService")
          .sort(byName)
          .map(summary),
      });
    });
  }
}

function summary({ id, name, taxiNumber }: VehicleSummary | Vehicle): VehicleSummary {
  return { id, name, taxiNumber };
}
