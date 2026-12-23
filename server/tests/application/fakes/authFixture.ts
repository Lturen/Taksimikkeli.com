import { Login, type LoginResult } from "../../../src/application/auth/Login.js";
import type { CurrentUser } from "../../../src/application/shared/CurrentUser.js";
import type { Settings } from "../../../src/domain/ports/Settings.js";
import { Email } from "../../../src/domain/shared/Email.js";
import type { Result } from "../../../src/domain/shared/Result.js";
import type { Role } from "../../../src/domain/users/Role.js";
import { User } from "../../../src/domain/users/User.js";
import { FakePasswordHasher } from "./FakePasswordHasher.js";
import { FakeTokenService } from "./FakeTokenService.js";
import { FixedClock } from "./FixedClock.js";
import { InMemoryUnitOfWork } from "./InMemoryUnitOfWork.js";
import { sha256 } from "./sha256.js";
import { testSettings } from "./testSettings.js";

/** Yhteinen lähtötila tokenien use case -testeille (speksi 002). */
export class AuthFixture {
  readonly uow = new InMemoryUnitOfWork();
  readonly clock: FixedClock;
  readonly tokenService = new FakeTokenService();
  readonly passwordHasher = new FakePasswordHasher();
  readonly settings: Settings;

  constructor(nowIso: string, settings: Settings = testSettings()) {
    this.clock = new FixedClock(nowIso);
    this.settings = settings;
  }

  /** Lisää käyttäjän; salasana tiivistetään kuten frontti ja backend yhdessä. */
  async seedUser(input: { email: string; role?: Role; name?: string }): Promise<User> {
    const email = Email.create(input.email, { maxLength: this.settings.emailMaxLength });
    if (!email.ok) throw new Error(`Testin sähköposti on virheellinen: ${input.email}`);
    const user = User.restore({
      id: this.uow.users.nextId(),
      name: input.name ?? "Matti Virtanen",
      email: email.value,
      passwordHash: `fake-bcrypt:${sha256("Taksi-2026")}`,
      role: input.role ?? "Admin",
      createdAt: this.clock.now(),
      deletedAt: null,
    });
    await this.uow.users.add(user);
    return user;
  }

  /** Merkitsee käyttäjän poistetuksi suoraan repositorioon (poisto toimintona: 003). */
  async deleteUser(user: User): Promise<void> {
    await this.uow.users.save(User.restore({ ...user.toProps(), deletedAt: this.clock.now() }));
  }

  /** Vaihtaa käyttäjän roolin suoraan repositorioon. */
  async changeRole(user: User, role: Role): Promise<void> {
    await this.uow.users.save(User.restore({ ...user.toProps(), role }));
  }

  /** Kutsuja sellaisena kuin GetCurrentUser antaa sen use caselle (J4). */
  actor(user: User): CurrentUser {
    return { id: user.id, name: user.name, email: user.email.value, role: user.role };
  }

  /** Kirjautuu ja palauttaa tokenit. Yksi kirjautuminen = yksi laite. */
  async login(
    email: string,
    password = "Taksi-2026",
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const result = await this.tryLogin(email, password);
    if (!result.ok) throw new Error(`Testin kirjautuminen epäonnistui: ${result.error.code}`);
    return { accessToken: result.value.accessToken, refreshToken: result.value.refreshToken };
  }

  /** Yrittää kirjautua ja palauttaa use casen tuloksen sellaisenaan. */
  async tryLogin(email: string, password: string): Promise<Result<LoginResult>> {
    const login = new Login({
      unitOfWork: this.uow,
      passwordHasher: this.passwordHasher,
      tokenService: this.tokenService,
      clock: this.clock,
      settings: this.settings,
    });
    return login.execute({ email, password: sha256(password) });
  }

  /** Tallennettu token sen selväkielisen arvon perusteella. */
  async storedToken(refreshToken: string) {
    return this.uow.refreshTokens.findByHash(this.tokenService.hashRefreshToken(refreshToken));
  }
}
