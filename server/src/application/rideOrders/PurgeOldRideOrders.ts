import type { LocalTime } from "../../domain/ports/LocalTime.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";

/** Riippuvuudet konstruktorissa. */
export interface PurgeOldRideOrdersDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
  localTime: LocalTime;
}

/** Use case: poistaa kuukauden vanhat tilaukset kaikkine henkilötietoineen (R10, 009 O11). */
export class PurgeOldRideOrders {
  constructor(private readonly deps: PurgeOldRideOrdersDeps) {}

  async execute(): Promise<Result<{ deleted: number }>> {
    const { unitOfWork, clock, settings, localTime } = this.deps;
    const limit = localTime.addMonths(clock.now(), -settings.rideOrderRetentionMonths);
    const deleted = await unitOfWork.run((repos) =>
      repos.rideOrders.deleteCreatedAtOrBefore(limit),
    );
    return ok({ deleted });
  }
}
