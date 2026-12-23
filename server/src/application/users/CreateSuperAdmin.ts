import type { PasswordHasher } from "../../domain/ports/PasswordHasher.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { Email } from "../../domain/shared/Email.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import { Password } from "../../domain/users/Password.js";
import { User } from "../../domain/users/User.js";

/** Komennon syöte. Salasana on jo SHA-256-tiiviste; komento on tarkistanut pituuden (K3, 001 O10). */
export interface CreateSuperAdminCommand {
  name: string;
  email: string;
  password: string;
}

/** Riippuvuudet konstruktorissa. */
export interface CreateSuperAdminDeps {
  unitOfWork: UnitOfWork;
  passwordHasher: PasswordHasher;
  clock: Clock;
  settings: Settings;
}

/**
 * Use case: yhden SuperAdminin luonti palvelimen komentoriviltä (K7, 001 O8, O11).
 * Sähköposti on uniikki myös poistettujen kesken (K1, A15), ja vain bcrypt-tiiviste tallennetaan (K4).
 */
export class CreateSuperAdmin {
  constructor(private readonly deps: CreateSuperAdminDeps) {}

  async execute(command: CreateSuperAdminCommand): Promise<Result<{ id: string }>> {
    const { unitOfWork, passwordHasher, clock, settings } = this.deps;
    const now = clock.now();

    const name = User.validateName(command.name, settings.userNameMaxLength);
    if (!name.ok) return name;
    const email = Email.create(command.email, { maxLength: settings.emailMaxLength });
    if (!email.ok) return email;
    const password = Password.create(command.password);
    if (!password.ok) return password;

    return unitOfWork.run(async (repos) => {
      if ((await repos.users.findByEmail(email.value)) !== null) {
        return fail(ruleViolation("EMAIL_TAKEN", "Sähköposti on jo käytössä."));
      }

      const passwordHash = await passwordHasher.hash(password.value);
      const user = User.create(
        {
          id: repos.users.nextId(),
          name: name.value,
          email: email.value,
          passwordHash,
          role: "SuperAdmin",
          now,
        },
        { nameMaxLength: settings.userNameMaxLength },
      );
      if (!user.ok) return user;

      await repos.users.add(user.value);
      return ok({ id: user.value.id });
    });
  }
}
