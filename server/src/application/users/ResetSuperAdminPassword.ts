import type { PasswordHasher } from "../../domain/ports/PasswordHasher.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { Email } from "../../domain/shared/Email.js";
import { fail, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import { Password } from "../../domain/users/Password.js";
import { replacePassword } from "./replacePassword.js";

/** Komennon syöte. Salasana on jo SHA-256-tiiviste; komento on tarkistanut pituuden (K3). */
export interface ResetSuperAdminPasswordCommand {
  email: string;
  newPassword: string;
}

/** Riippuvuudet konstruktorissa. */
export interface ResetSuperAdminPasswordDeps {
  unitOfWork: UnitOfWork;
  passwordHasher: PasswordHasher;
  clock: Clock;
  settings: Settings;
}

/**
 * Use case: SuperAdminin unohtuneen salasanan vaihto palvelimen komentoriviltä (K11, J9, J10).
 * Ei tarkista kutsujaa, joten sitä ei saa liittää reittiin. Työntekijän salasanan asettaa SuperAdmin (K5).
 */
export class ResetSuperAdminPassword {
  constructor(private readonly deps: ResetSuperAdminPasswordDeps) {}

  async execute(command: ResetSuperAdminPasswordCommand): Promise<Result<void>> {
    const { unitOfWork, passwordHasher, clock, settings } = this.deps;
    const now = clock.now();

    const email = Email.create(command.email, { maxLength: settings.emailMaxLength });
    if (!email.ok) return email;
    const password = Password.create(command.newPassword);
    if (!password.ok) return password;

    return unitOfWork.run(async (repos) => {
      const found = await repos.users.findByEmail(email.value);
      const user = found === null ? null : await repos.users.findByIdForUpdate(found.id);
      if (user === null || user.isDeleted || user.role !== "SuperAdmin") {
        return fail(ruleViolation("USER_NOT_FOUND", "SuperAdminia ei löydy tällä sähköpostilla."));
      }
      const passwordHash = await passwordHasher.hash(password.value);
      return replacePassword(repos, user, passwordHash, now);
    });
  }
}
