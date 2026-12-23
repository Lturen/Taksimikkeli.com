import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { Email } from "../../domain/shared/Email.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { emailTaken } from "../../domain/users/emailTaken.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { findEmployeeForUpdate } from "./findEmployeeForUpdate.js";
import { toUserView, type UserView } from "./UserView.js";

/** Työntekijän uudet tiedot. */
export interface UpdateEmployeeCommand {
  currentUser: CurrentUser;
  userId: string;
  name: string;
  email: string;
}

/** Riippuvuudet konstruktorissa. */
export interface UpdateEmployeeDeps {
  unitOfWork: UnitOfWork;
  settings: Settings;
}

/** Use case: SuperAdmin muokkaa työntekijän nimeä ja sähköpostia (K12). Istunnot säilyvät (003 O10). */
export class UpdateEmployee {
  constructor(private readonly deps: UpdateEmployeeDeps) {}

  async execute(command: UpdateEmployeeCommand): Promise<Result<UserView>> {
    const { unitOfWork, settings } = this.deps;

    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    const email = Email.create(command.email, { maxLength: settings.emailMaxLength });
    if (!email.ok) return email;

    return unitOfWork.run(async (repos) => {
      const employee = await findEmployeeForUpdate(repos, command.userId);
      if (!employee.ok) return employee;
      const user = employee.value;

      const updated = user.updateDetails(
        { name: command.name, email: email.value },
        { nameMaxLength: settings.userNameMaxLength },
      );
      if (!updated.ok) return updated;

      const owner = await repos.users.findByEmail(email.value);
      if (owner !== null && owner.id !== user.id) return fail(emailTaken()); // H18

      const saved = await repos.users.save(user);
      return saved.ok ? ok(toUserView(user)) : saved;
    });
  }
}
