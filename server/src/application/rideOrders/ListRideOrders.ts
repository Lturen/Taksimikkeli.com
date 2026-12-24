import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { RideOrder } from "../../domain/rideOrders/RideOrder.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { toRideOrderViews, type RideOrderView } from "./RideOrderView.js";

/** Riippuvuudet konstruktorissa. */
export interface ListRideOrdersDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
}

/** Use case: hallintalista SuperAdminille. Uudet noutoajan mukaan, sitten käsitellyt (009 O8). */
export class ListRideOrders {
  constructor(private readonly deps: ListRideOrdersDeps) {}

  async execute(command: { currentUser: CurrentUser }): Promise<Result<RideOrderView[]>> {
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    const now = this.deps.clock.now();
    return this.deps.unitOfWork.run(async (repos) => {
      const orders = (await repos.rideOrders.listAll()).sort(newFirst);
      return ok(await toRideOrderViews(repos, orders, now));
    });
  }
}

/** Uudet aikaisin nouto ensin, käsitellyt viimeisin päätös ensin. */
function newFirst(a: RideOrder, b: RideOrder): number {
  if (a.decidedAt === null || b.decidedAt === null) {
    if (a.decidedAt !== null) return 1;
    if (b.decidedAt !== null) return -1;
    return a.pickupTime.getTime() - b.pickupTime.getTime();
  }
  return b.decidedAt.getTime() - a.decidedAt.getTime();
}
