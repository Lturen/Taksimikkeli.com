import { LoginAttempts } from "../../domain/auth/LoginAttempts.js";
import { RefreshToken } from "../../domain/auth/RefreshToken.js";
import type { PasswordHasher } from "../../domain/ports/PasswordHasher.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { TokenService } from "../../domain/ports/TokenService.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { Email } from "../../domain/shared/Email.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import { ruleViolation } from "../../domain/shared/RuleViolation.js";
import type { Role } from "../../domain/users/Role.js";
import { Password } from "../../domain/users/Password.js";

/** Kirjautumisen syöte: sähköposti ja frontin SHA-256-tiiviste (K3b). */
export interface LoginCommand {
  email: string;
  password: string;
}

/** Kirjautuneen käyttäjän tiedot vastauksessa (rajapinta.md, Me). */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

/** Onnistuneen kirjautumisen tulos. Refresh-token menee evästeeseen, ei vastauksen runkoon (A84). */
export interface LoginResult {
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
  user: AuthUser;
}

/** Riippuvuudet konstruktorissa (arkkitehtuuri.md, Konventiot). */
export interface LoginDeps {
  unitOfWork: UnitOfWork;
  passwordHasher: PasswordHasher;
  tokenService: TokenService;
  clock: Clock;
  settings: Settings;
}

/** Sama virhe väärälle sähköpostille, väärälle salasanalle ja poistetulle käyttäjälle (J1). */
const loginFailed = () => ruleViolation("LOGIN_FAILED", "Sähköposti tai salasana on väärin.");

/**
 * Use case: kirjautuminen (speksi 001). Toteuttaa säännöt J1, J2 ja K10.
 * Virheellinen pyyntö (K2, K3b) hylätään ennen laskuria, joten se ei kasvata sitä.
 */
export class Login {
  constructor(private readonly deps: LoginDeps) {}

  async execute(command: LoginCommand): Promise<Result<LoginResult>> {
    const { unitOfWork, passwordHasher, tokenService, clock, settings } = this.deps;
    const now = clock.now();

    const email = Email.create(command.email, { maxLength: settings.emailMaxLength });
    if (!email.ok) return email;
    const password = Password.create(command.password);
    if (!password.ok) return password;

    return unitOfWork.run(async (repos) => {
      const attempts =
        (await repos.loginAttempts.findByEmail(email.value)) ?? LoginAttempts.start(email.value);

      if (attempts.isLocked(now)) {
        return fail(
          ruleViolation("TOO_MANY_ATTEMPTS", "Liian monta yritystä. Yritä myöhemmin uudelleen.", {
            retryAfterSeconds: attempts.retryAfterSeconds(now),
          }),
        );
      }

      const user = await repos.users.findByEmail(email.value);
      // Vertailu ajetaan aina, myös tuntemattomalle ja poistetulle, jotta vastausaika on sama (J1).
      const passwordMatches = await passwordHasher.verify(
        password.value,
        user?.passwordHash ?? null,
      );
      const valid = user !== null && !user.isDeleted && passwordMatches;

      if (!valid || user === null) {
        attempts.registerFailure(now, {
          maxFailedAttempts: settings.loginMaxFailedAttempts,
          lockoutMinutes: settings.loginLockoutMinutes,
        });
        await repos.loginAttempts.save(attempts);
        return fail(loginFailed());
      }

      if (attempts.failedCount(now) > 0) {
        attempts.reset();
        await repos.loginAttempts.save(attempts);
      }

      const access = tokenService.createAccessToken({
        userId: user.id,
        now,
        expiresInMinutes: settings.accessTokenMinutes,
      });
      const refresh = tokenService.createRefreshToken();
      const refreshToken = RefreshToken.create({
        id: repos.refreshTokens.nextId(),
        userId: user.id,
        tokenHash: refresh.tokenHash,
        now,
        validForDays: settings.refreshTokenDays,
      });
      await repos.refreshTokens.add(refreshToken);

      return ok({
        accessToken: access.token,
        accessTokenExpiresAt: access.expiresAt,
        refreshToken: refresh.token,
        refreshTokenExpiresAt: refreshToken.expiresAt,
        user: { id: user.id, name: user.name, email: user.email.value, role: user.role },
      });
    });
  }
}
