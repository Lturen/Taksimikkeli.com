import type { PasswordHasher } from "../../domain/ports/PasswordHasher.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import { Password } from "../../domain/users/Password.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { findEmployeeForUpdate } from "./findEmployeeForUpdate.js";
import { replacePassword } from "./replacePassword.js";

/** Työntekijän uusi salasana frontin tiivisteenä (K3b). */
export interface SetEmployeePasswordCommand {
  currentUser: CurrentUser;
  userId: string;
  newPassword: string;
}

/** Riippuvuudet konstruktorissa. */
export interface SetEmployeePasswordDeps {
  unitOfWork: UnitOfWork;
  passwordHasher: PasswordHasher;
  clock: Clock;
}

/** Use case: SuperAdmin asettaa työntekijälle uuden salasanan (K5, J9, J10). Ei koske omaa tiliä (003 O6). */
export class SetEmployeePassword {
  constructor(private readonly deps: SetEmployeePasswordDeps) {}

  async execute(command: SetEmployeePasswordCommand): Promise<Result<void>> {
    const { unitOfWork, passwordHasher, clock } = this.deps;
    const now = clock.now();

    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    if (command.userId === command.currentUser.id) {
      return fail(
        ruleViolation(
          "OWN_PASSWORD_REQUIRES_CURRENT",
          "Vaihda oma salasanasi antamalla nykyinen salasana.",
        ),
      ); // H11
    }
    const password = Password.create(command.newPassword);
    if (!password.ok) return password;

    return unitOfWork.run(async (repos) => {
      const employee = await findEmployeeForUpdate(repos, command.userId);
      if (!employee.ok) return employee;
      const passwordHash = await passwordHasher.hash(password.value);
      return replacePassword(repos, employee.value, passwordHash, now);
    });
  }
}
