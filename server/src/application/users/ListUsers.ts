import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { byName } from "../shared/byName.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { toUserView, type UserView } from "./UserView.js";

/** Syöte: vain kutsuja. */
export interface ListUsersCommand {
  currentUser: CurrentUser;
}

/** Riippuvuudet konstruktorissa. */
export interface ListUsersDeps {
  unitOfWork: UnitOfWork;
}

/** Use case: käyttäjälista SuperAdminille nimen mukaan suomen aakkosissa, ilman poistettuja (003 O4). */
export class ListUsers {
  constructor(private readonly deps: ListUsersDeps) {}

  async execute(command: ListUsersCommand): Promise<Result<UserView[]>> {
    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;

    const users = await this.deps.unitOfWork.run((repos) => repos.users.listActive());
    return ok(
      users.map(toUserView).sort((a, b) => byName(a, b) || a.email.localeCompare(b.email, "fi")),
    );
  }
}
