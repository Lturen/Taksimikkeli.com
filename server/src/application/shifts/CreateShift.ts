import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { TimeRange } from "../../domain/shared/TimeRange.js";
import { Shift } from "../../domain/shifts/Shift.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { checkAssignable, checkNoOverlap, type ShiftInput } from "./shiftChecks.js";
import { toShiftView, type ShiftView } from "./ShiftView.js";

/** Uuden vuoron tiedot. Luoja on aina kutsuja (005 A1). */
export interface CreateShiftCommand extends ShiftInput {
  currentUser: CurrentUser;
}

/** Riippuvuudet konstruktorissa. */
export interface CreateShiftDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
}

/**
 * Use case: SuperAdmin lisää vuoron (V1–V5, V9, V10). Kuljettajan ja auton rivit varataan aina
 * tässä järjestyksessä, joten samanaikaiset vuorot ja poistot eivät ohita sääntöjä (005 H17, C5, K8).
 */
export class CreateShift {
  constructor(private readonly deps: CreateShiftDeps) {}

  async execute(command: CreateShiftCommand): Promise<Result<ShiftView>> {
    const { unitOfWork, clock, settings } = this.deps;
    const { currentUser, driverId, vehicleId, info = null } = command;
    const now = clock.now();
    const allowed = requireSuperAdmin(currentUser);
    if (!allowed.ok) return allowed;
    const range = TimeRange.create(command, { maxHours: settings.shiftMaxHours });
    if (!range.ok) return range;

    return unitOfWork.run(async (repos) => {
      const created = Shift.create(
        {
          id: repos.shifts.nextId(),
          driverId,
          vehicleId,
          range: range.value,
          info,
          createdById: currentUser.id,
        },
        { infoMaxLength: settings.shiftInfoMaxLength },
        now,
      );
      if (!created.ok) return created;
      const shift = created.value;

      const driver = await repos.users.findByIdForUpdate(driverId);
      const vehicle = await repos.vehicles.findByIdForUpdate(vehicleId);
      const assignable = checkAssignable(driver, vehicle);
      if (!assignable.ok) return assignable;
      const free = await checkNoOverlap(repos.shifts, shift);
      if (!free.ok) return free;

      const added = await repos.shifts.add(shift);
      return added.ok ? ok(await toShiftView(repos, shift, currentUser, now)) : added;
    });
  }
}
