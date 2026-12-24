import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { shiftNotFound } from "./shiftChecks.js";

/** Poistettava vuoro. */
export interface DeleteShiftCommand {
  currentUser: CurrentUser;
  shiftId: string;
}

/** Riippuvuudet konstruktorissa. */
export interface DeleteShiftDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
}

/** Use case: SuperAdmin poistaa tulevan vuoron (V5, V9). Muistiinpanot säilyvät ilman vuoroa (M7). */
export class DeleteShift {
  constructor(private readonly deps: DeleteShiftDeps) {}

  async execute(command: DeleteShiftCommand): Promise<Result<void>> {
    const { unitOfWork, clock } = this.deps;
    const now = clock.now();
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    return unitOfWork.run(async ({ shifts, notes }) => {
      const shift = await shifts.findByIdForUpdate(command.shiftId);
      if (shift === null) return shiftNotFound();
      const deletable = shift.ensureDeletable(now);
      if (!deletable.ok) return deletable;
      await notes.detachShift(shift.id);
      await shifts.delete(shift.id);
      return ok(undefined);
    });
  }
}
