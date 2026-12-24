import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { rideOrderNotFound } from "./rideOrderRules.js";
import { toRideOrderView, type RideOrderView } from "./RideOrderView.js";

/** Riippuvuudet konstruktorissa. */
export interface GetRideOrderDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
}

/** Use case: SuperAdmin avaa tilauksen. Avaaminen ei muuta tilaa (R8, R13). */
export class GetRideOrder {
  constructor(private readonly deps: GetRideOrderDeps) {}

  async execute(command: {
    currentUser: CurrentUser;
    rideOrderId: string;
  }): Promise<Result<RideOrderView>> {
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    const now = this.deps.clock.now();
    return this.deps.unitOfWork.run(async (repos) => {
      const order = await repos.rideOrders.findById(command.rideOrderId);
      return order === null ? rideOrderNotFound() : ok(await toRideOrderView(repos, order, now));
    });
  }
}
