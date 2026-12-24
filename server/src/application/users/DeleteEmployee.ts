import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { findEmployeeForUpdate } from "./findEmployeeForUpdate.js";

/** Poistettava työntekijä. */
export interface DeleteEmployeeCommand {
  currentUser: CurrentUser;
  userId: string;
}

/** Riippuvuudet konstruktorissa. */
export interface DeleteEmployeeDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
}

/**
 * Use case: SuperAdmin poistaa työntekijän (K5, K8, K9). Poisto on pehmeä. Tokenit
 * mitätöidään ja tulevat vuorot poistetaan samassa transaktiossa; kesken oleva vuoro säilyy.
 */
export class DeleteEmployee {
  constructor(private readonly deps: DeleteEmployeeDeps) {}

  async execute(command: DeleteEmployeeCommand): Promise<Result<void>> {
    const { unitOfWork, clock } = this.deps;
    const now = clock.now();

    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    return unitOfWork.run(async (repos) => {
      const employee = await findEmployeeForUpdate(repos, command.userId);
      if (!employee.ok) return employee;

      employee.value.markDeleted(now);
      const saved = await repos.users.save(employee.value);
      if (!saved.ok) return saved;
      await repos.refreshTokens.revokeAllForUser(employee.value.id, now);
      await repos.shifts.deleteUpcomingForDriver(employee.value.id, now);
      return ok(undefined);
    });
  }
}
