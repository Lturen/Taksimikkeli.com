import type { PasswordHasher } from "../../domain/ports/PasswordHasher.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { Email } from "../../domain/shared/Email.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { emailTaken } from "../../domain/users/emailTaken.js";
import { Password } from "../../domain/users/Password.js";
import { User } from "../../domain/users/User.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { toUserView, type UserView } from "./UserView.js";

/** Uuden työntekijän tiedot. Roolia ei oteta vastaan (K7). Salasana on frontin tiiviste (K3b). */
export interface CreateEmployeeCommand {
  currentUser: CurrentUser;
  name: string;
  email: string;
  password: string;
}

/** Riippuvuudet konstruktorissa. */
export interface CreateEmployeeDeps {
  unitOfWork: UnitOfWork;
  passwordHasher: PasswordHasher;
  clock: Clock;
  settings: Settings;
}

/** Use case: SuperAdmin lisää työntekijän (K5). Rooli on aina Admin (K7), sähköposti uniikki (K1). */
export class CreateEmployee {
  constructor(private readonly deps: CreateEmployeeDeps) {}

  async execute(command: CreateEmployeeCommand): Promise<Result<UserView>> {
    const { unitOfWork, passwordHasher, clock, settings } = this.deps;
    const now = clock.now();

    const allowed = requireSuperAdmin(command.currentUser);
    if (!allowed.ok) return allowed;
    const name = User.validateName(command.name, settings.userNameMaxLength);
    if (!name.ok) return name;
    const email = Email.create(command.email, { maxLength: settings.emailMaxLength });
    if (!email.ok) return email;
    const password = Password.create(command.password);
    if (!password.ok) return password;

    return unitOfWork.run(async (repos) => {
      if ((await repos.users.findByEmail(email.value)) !== null) return fail(emailTaken()); // H3, H4

      const user = User.create(
        {
          id: repos.users.nextId(),
          name: name.value,
          email: email.value,
          passwordHash: await passwordHasher.hash(password.value),
          role: "Admin",
          now,
        },
        { nameMaxLength: settings.userNameMaxLength },
      );
      if (!user.ok) return user;

      const added = await repos.users.add(user.value); // H14: rinnakkainen lisäys
      return added.ok ? ok(toUserView(user.value)) : added;
    });
  }
}
