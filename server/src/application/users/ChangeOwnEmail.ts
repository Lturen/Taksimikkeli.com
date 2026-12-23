import type { PasswordHasher } from "../../domain/ports/PasswordHasher.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { Email } from "../../domain/shared/Email.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import { emailTaken } from "../../domain/users/emailTaken.js";
import { Password } from "../../domain/users/Password.js";
import { toCurrentUser } from "../auth/issueSession.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { requireSuperAdmin } from "../shared/requireSuperAdmin.js";
import { verifyCurrentPassword } from "./verifyCurrentPassword.js";

/** Uusi sähköposti ja nykyinen salasana frontin tiivisteenä (K3b). */
export interface ChangeOwnEmailCommand {
  currentUser: CurrentUser;
  currentPassword: string;
  newEmail: string;
}

/** Riippuvuudet konstruktorissa. */
export interface ChangeOwnEmailDeps {
  unitOfWork: UnitOfWork;
  passwordHasher: PasswordHasher;
  clock: Clock;
  settings: Settings;
}

/** Use case: SuperAdmin vaihtaa oman sähköpostinsa nykyisellä salasanallaan (K13). Istunnot säilyvät (003 O10). */
export class ChangeOwnEmail {
  constructor(private readonly deps: ChangeOwnEmailDeps) {}

  async execute(command: ChangeOwnEmailCommand): Promise<Result<CurrentUser>> {
    const { unitOfWork, passwordHasher, clock, settings } = this.deps;
    const now = clock.now();

    const allowed = requireSuperAdmin(command.currentUser); // H23
    if (!allowed.ok) return allowed;
    const email = Email.create(command.newEmail, { maxLength: settings.emailMaxLength });
    if (!email.ok) return email;
    const password = Password.create(command.currentPassword);
    if (!password.ok) return password;

    return unitOfWork.run(async (repos) => {
      const user = await repos.users.findByIdForUpdate(command.currentUser.id);
      if (user === null || user.isDeleted) {
        return fail(ruleViolation("AUTH_REQUIRED", "Kirjautuminen vaaditaan.")); // K10
      }

      const verified = await verifyCurrentPassword({
        repos,
        user,
        password: password.value,
        passwordHasher,
        settings,
        now,
      });
      if (!verified.ok) return verified;

      const owner = await repos.users.findByEmail(email.value);
      if (owner !== null && owner.id !== user.id) return fail(emailTaken()); // H22

      user.changeEmail(email.value);
      const saved = await repos.users.save(user);
      if (!saved.ok) return saved;

      const attempts = verified.value; // vanhan sähköpostin laskuri
      if (attempts.failedCount(now) > 0) {
        attempts.reset();
        await repos.loginAttempts.save(attempts);
      }
      return ok(toCurrentUser(user));
    });
  }
}
