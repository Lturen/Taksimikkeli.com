import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { TimeRange } from "../../domain/shared/TimeRange.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { checkAssignable, checkNoOverlap, shiftNotFound, type ShiftInput } from "./shiftChecks.js";
import { toShiftView, type ShiftView } from "./ShiftView.js";

/** Vuoron uudet tiedot, kaikki kentät aina mukana (rajapinta.md). */
export interface UpdateShiftCommand extends ShiftInput {
  currentUser: CurrentUser;
  shiftId: string;
}

/** Riippuvuudet konstruktorissa. */
export interface UpdateShiftDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
}

/**
 * Use case: SuperAdmin muuttaa vuoroa. Tuleva vuoro tarkistetaan kuin uusi (005 O5). Kesken olevan
 * päättymisaikaa voi muuttaa, vaikka auto olisi Huollossa tai kuljettaja poistettu (005 O6, 003 A10).
 */
export class UpdateShift {
  constructor(private readonly deps: UpdateShiftDeps) {}

  async execute(command: UpdateShiftCommand): Promise<Result<ShiftView>> {
    const { unitOfWork, clock, settings } = this.deps;
    const { currentUser, shiftId, driverId, vehicleId, info = null } = command;
    const now = clock.now();
    const allowed = requireSuperAdmin(currentUser);
    if (!allowed.ok) return allowed;

    return unitOfWork.run(async (repos) => {
      // Sama järjestys kuin poistoissa (käyttäjä, auto, vuoro), jotta lukitukset eivät jää ristiin.
      const driver = await repos.users.findByIdForUpdate(driverId);
      const vehicle = await repos.vehicles.findByIdForUpdate(vehicleId);
      const shift = await repos.shifts.findByIdForUpdate(shiftId);
      if (shift === null) return shiftNotFound();
      const wasUpcoming = shift.phaseAt(now) === "Upcoming";

      const range = TimeRange.create(command, { maxHours: settings.shiftMaxHours });
      if (!range.ok) return range;
      const updated = shift.update(
        { driverId, vehicleId, range: range.value, info },
        { infoMaxLength: settings.shiftInfoMaxLength },
        now,
      );
      if (!updated.ok) return updated;

      if (wasUpcoming) {
        const assignable = checkAssignable(driver, vehicle);
        if (!assignable.ok) return assignable;
      }
      const free = await checkNoOverlap(repos.shifts, shift);
      if (!free.ok) return free;

      const saved = await repos.shifts.save(shift);
      return saved.ok ? ok(await toShiftView(repos, shift, currentUser, now)) : saved;
    });
  }
}
