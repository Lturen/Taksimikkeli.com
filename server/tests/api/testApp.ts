import type { Express } from "express";
import { createApp } from "../../src/api/app.js";
import { GetCurrentUser } from "../../src/application/auth/GetCurrentUser.js";
import { Login } from "../../src/application/auth/Login.js";
import { Logout } from "../../src/application/auth/Logout.js";
import { RefreshSession } from "../../src/application/auth/RefreshSession.js";
import { CreateSuperAdmin } from "../../src/application/users/CreateSuperAdmin.js";
import { ChangeOwnEmail } from "../../src/application/users/ChangeOwnEmail.js";
import { ChangeOwnPassword } from "../../src/application/users/ChangeOwnPassword.js";
import { CreateEmployee } from "../../src/application/users/CreateEmployee.js";
import { DeleteEmployee } from "../../src/application/users/DeleteEmployee.js";
import { ListUsers } from "../../src/application/users/ListUsers.js";
import { ResetSuperAdminPassword } from "../../src/application/users/ResetSuperAdminPassword.js";
import { SetEmployeePassword } from "../../src/application/users/SetEmployeePassword.js";
import { UpdateEmployee } from "../../src/application/users/UpdateEmployee.js";
import { CreateVehicle } from "../../src/application/vehicles/CreateVehicle.js";
import { DeleteVehicle } from "../../src/application/vehicles/DeleteVehicle.js";
import { ListVehicles } from "../../src/application/vehicles/ListVehicles.js";
import { SeedVehicles } from "../../src/application/vehicles/SeedVehicles.js";
import { SetVehicleStatus } from "../../src/application/vehicles/SetVehicleStatus.js";
import { UpdateVehicle } from "../../src/application/vehicles/UpdateVehicle.js";
import type { Settings } from "../../src/domain/ports/Settings.js";
import { Email } from "../../src/domain/shared/Email.js";
import { Password } from "../../src/domain/users/Password.js";
import type { Role } from "../../src/domain/users/Role.js";
import { User } from "../../src/domain/users/User.js";
import { PrismaUnitOfWork } from "../../src/infrastructure/persistence/PrismaUnitOfWork.js";
import { createPrismaClient } from "../../src/infrastructure/persistence/prismaClient.js";
import { BcryptPasswordHasher } from "../../src/infrastructure/security/BcryptPasswordHasher.js";
import { JwtTokenService } from "../../src/infrastructure/security/JwtTokenService.js";
import { FixedClock } from "../application/fakes/FixedClock.js";
import { RecordingLogger } from "../application/fakes/RecordingLogger.js";
import { sha256 } from "../application/fakes/sha256.js";
import { testSettings } from "../application/fakes/testSettings.js";

/**
 * API-testien kokoonpano (arkkitehtuuri.md, Testit; A83).
 * Sama kokoaminen kuin main.ts:ssä, mutta kello on kiinteä, loki kerätään muistiin
 * ja bcryptin työmäärä on pieni, jotta testit ovat nopeita.
 * Tietokanta on `.env.test`-tiedoston DATABASE_URL (taksimikkeli_test).
 */

const TEST_DATABASE_URL = process.env.DATABASE_URL ?? "";
export const TEST_JWT_SECRET = "test-secret-joka-on-vahintaan-32-merkkia-pitka";
const TEST_BCRYPT_COST = 4;

export interface TestApp {
  app: Express;
  clock: FixedClock;
  logger: RecordingLogger;
  /** Luo SuperAdminin samalla use casella kuin komento `npm run create-superadmin`. */
  createSuperAdmin(input: { name: string; email: string; password: string }): Promise<void>;
  /** Vaihtaa SuperAdminin salasanan kuten komento `npm run reset-superadmin-password` (K11). */
  resetSuperAdminPassword(input: { email: string; password: string }): Promise<void>;
  /** Luo alun autot kuten `npx prisma db seed` (004 O1). */
  seedVehicles(): Promise<void>;
  /** Lisää käyttäjän suoraan tietokantaan. */
  seedUser(input: {
    name?: string;
    email: string;
    password: string;
    role?: Role;
    deletedAt?: Date | null;
  }): Promise<void>;
  /** Lukee käyttäjän rivin tietokannasta. */
  findUser(email: string): Promise<User | null>;
  /** Merkitsee käyttäjän poistetuksi suoraan tietokantaan (poisto toimintona: 003). */
  deleteUser(email: string): Promise<void>;
  /** Vaihtaa käyttäjän roolin suoraan tietokantaan (spec 002 A8). */
  changeRole(email: string, role: Role): Promise<void>;
  /** Mitätöi käyttäjän kaikki refresh-tokenit kuten salasanan vaihto (J9, spec 002 H10). */
  revokeAllRefreshTokens(email: string): Promise<void>;
  /** Refresh-tokenien rivit sellaisinaan (spec 002 A6). */
  refreshTokenRows(): Promise<Record<string, unknown>[]>;
  /** Tyhjentää kaikki taulut (paitsi Prisman migraatiotaulun). */
  resetDatabase(): Promise<void>;
  close(): Promise<void>;
}

function emailOf(raw: string): Email {
  const result = Email.create(raw, { maxLength: 100 });
  if (!result.ok) throw new Error(`Testin sähköposti on virheellinen: ${raw}`);
  return result.value;
}

export function createTestApp(
  options: { now?: string; settings?: Partial<Settings> } = {},
): TestApp {
  if (TEST_DATABASE_URL === "" || !TEST_DATABASE_URL.includes("_test")) {
    throw new Error(
      "API-testit vaativat DATABASE_URL:n, joka osoittaa testikantaan (_test), ks. .env.test.",
    );
  }

  const settings = testSettings(options.settings);
  const clock = new FixedClock(options.now ?? "2027-01-05T10:00:00+02:00");
  const logger = new RecordingLogger();
  const prisma = createPrismaClient(TEST_DATABASE_URL);
  const unitOfWork = new PrismaUnitOfWork(prisma);
  const passwordHasher = new BcryptPasswordHasher(TEST_BCRYPT_COST);
  const tokenService = new JwtTokenService(TEST_JWT_SECRET);

  const login = new Login({ unitOfWork, passwordHasher, tokenService, clock, settings });
  const refreshSession = new RefreshSession({ unitOfWork, tokenService, clock, settings });
  const logout = new Logout({ unitOfWork, tokenService, clock });
  const getCurrentUser = new GetCurrentUser({ unitOfWork, tokenService, clock });
  const createSuperAdminUseCase = new CreateSuperAdmin({
    unitOfWork,
    passwordHasher,
    clock,
    settings,
  });

  const resetSuperAdminPasswordUseCase = new ResetSuperAdminPassword({
    unitOfWork,
    passwordHasher,
    clock,
    settings,
  });

  const app = createApp({
    useCases: {
      login,
      refreshSession,
      logout,
      getCurrentUser,
      listUsers: new ListUsers({ unitOfWork }),
      createEmployee: new CreateEmployee({ unitOfWork, passwordHasher, clock, settings }),
      updateEmployee: new UpdateEmployee({ unitOfWork, settings }),
      deleteEmployee: new DeleteEmployee({ unitOfWork, clock }),
      setEmployeePassword: new SetEmployeePassword({ unitOfWork, passwordHasher, clock }),
      changeOwnPassword: new ChangeOwnPassword({
        unitOfWork,
        passwordHasher,
        tokenService,
        clock,
        settings,
      }),
      changeOwnEmail: new ChangeOwnEmail({ unitOfWork, passwordHasher, clock, settings }),
      listVehicles: new ListVehicles({ unitOfWork }),
      createVehicle: new CreateVehicle({ unitOfWork, settings }),
      updateVehicle: new UpdateVehicle({ unitOfWork, settings }),
      setVehicleStatus: new SetVehicleStatus({ unitOfWork }),
      deleteVehicle: new DeleteVehicle({ unitOfWork, clock }),
    },
    logger,
    cookie: { secure: false },
    timeZone: "Europe/Helsinki",
    trustProxy: false,
  });

  async function updateUser(
    email: string,
    change: (user: User) => { deletedAt: Date | null; role: Role },
  ): Promise<void> {
    await unitOfWork.run(async (repos) => {
      const user = await repos.users.findByEmail(emailOf(email));
      if (!user) throw new Error(`Käyttäjää ei ole: ${email}`);
      const { deletedAt, role } = change(user);
      await repos.users.save(User.restore({ ...user.toProps(), role, deletedAt }));
    });
  }

  return {
    app,
    clock,
    logger,

    async createSuperAdmin(input) {
      const result = await createSuperAdminUseCase.execute({
        name: input.name,
        email: input.email,
        password: sha256(input.password),
      });
      if (!result.ok) throw new Error(`SuperAdminin luonti epäonnistui: ${result.error.code}`);
    },

    async resetSuperAdminPassword(input) {
      const result = await resetSuperAdminPasswordUseCase.execute({
        email: input.email,
        newPassword: sha256(input.password),
      });
      if (!result.ok) throw new Error(`Salasanan vaihto epäonnistui: ${result.error.code}`);
    },

    async seedVehicles() {
      const result = await new SeedVehicles({ unitOfWork, settings }).execute();
      if (!result.ok) throw new Error(`Autojen luonti epäonnistui: ${result.error.code}`);
    },

    async seedUser(input) {
      const password = Password.create(sha256(input.password));
      if (!password.ok) throw new Error("Testin salasana on virheellinen");
      const passwordHash = await passwordHasher.hash(password.value);
      await unitOfWork.run(async (repos) => {
        const added = await repos.users.add(
          User.restore({
            id: repos.users.nextId(),
            name: input.name ?? "Matti Virtanen",
            email: emailOf(input.email),
            passwordHash,
            role: input.role ?? "Admin",
            createdAt: clock.now(),
            deletedAt: input.deletedAt ?? null,
          }),
        );
        if (!added.ok) throw new Error(`Testin käyttäjän lisäys epäonnistui: ${added.error.code}`);
      });
    },

    async findUser(email) {
      return unitOfWork.run((repos) => repos.users.findByEmail(emailOf(email)));
    },

    async deleteUser(email) {
      await updateUser(email, (user) => ({ deletedAt: clock.now(), role: user.role }));
    },

    async changeRole(email, role) {
      await updateUser(email, () => ({ deletedAt: null, role }));
    },

    async revokeAllRefreshTokens(email) {
      await unitOfWork.run(async (repos) => {
        const user = await repos.users.findByEmail(emailOf(email));
        if (!user) throw new Error(`Käyttäjää ei ole: ${email}`);
        await repos.refreshTokens.revokeAllForUser(user.id, clock.now());
      });
    },

    async refreshTokenRows() {
      return prisma.$queryRaw<Record<string, unknown>[]>`SELECT * FROM refresh_tokens`;
    },

    async resetDatabase() {
      const tables = await prisma.$queryRaw<{ tablename: string }[]>`
        SELECT tablename FROM pg_tables
        WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
      if (tables.length === 0) return;
      const list = tables.map((t) => `"public"."${t.tablename}"`).join(", ");
      await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
    },

    async close() {
      await prisma.$disconnect();
    },
  };
}
