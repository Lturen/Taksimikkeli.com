import { mkdtempSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Express } from "express";
import { createApp } from "../../src/api/app.js";
import { GetCurrentUser } from "../../src/application/auth/GetCurrentUser.js";
import { Login } from "../../src/application/auth/Login.js";
import { Logout } from "../../src/application/auth/Logout.js";
import { RefreshSession } from "../../src/application/auth/RefreshSession.js";
import { CreateSuperAdmin } from "../../src/application/users/CreateSuperAdmin.js";
import { DeletePost } from "../../src/application/blog/DeletePost.js";
import { EditPost } from "../../src/application/blog/EditPost.js";
import { GetPost } from "../../src/application/blog/GetPost.js";
import { ListPosts } from "../../src/application/blog/ListPosts.js";
import { ListPublicPosts } from "../../src/application/blog/ListPublicPosts.js";
import { PublishPost } from "../../src/application/blog/PublishPost.js";
import { CreateShift } from "../../src/application/shifts/CreateShift.js";
import { DeleteShift } from "../../src/application/shifts/DeleteShift.js";
import { GetCalendar } from "../../src/application/shifts/GetCalendar.js";
import { GetVehiclesOnDuty } from "../../src/application/shifts/GetVehiclesOnDuty.js";
import { UpdateShift } from "../../src/application/shifts/UpdateShift.js";
import { CreateService } from "../../src/application/services/CreateService.js";
import { DeleteService } from "../../src/application/services/DeleteService.js";
import { GetServiceBySlug } from "../../src/application/services/GetServiceBySlug.js";
import { ListPublicServices } from "../../src/application/services/ListPublicServices.js";
import { ListServices } from "../../src/application/services/ListServices.js";
import { ReorderServices } from "../../src/application/services/ReorderServices.js";
import { UpdateService } from "../../src/application/services/UpdateService.js";
import { SeedServices } from "../../src/application/services/SeedServices.js";
import { CreateAnnouncement } from "../../src/application/announcements/CreateAnnouncement.js";
import { DeleteAnnouncement } from "../../src/application/announcements/DeleteAnnouncement.js";
import { ListAnnouncements } from "../../src/application/announcements/ListAnnouncements.js";
import { UpdateAnnouncement } from "../../src/application/announcements/UpdateAnnouncement.js";
import { GetFrontPage } from "../../src/application/site/GetFrontPage.js";
import { AcceptRideOrder } from "../../src/application/rideOrders/AcceptRideOrder.js";
import { GetRideOrder } from "../../src/application/rideOrders/GetRideOrder.js";
import { GetRideOrderOptions } from "../../src/application/rideOrders/GetRideOrderOptions.js";
import { ListRideOrders } from "../../src/application/rideOrders/ListRideOrders.js";
import { PurgeOldRideOrders } from "../../src/application/rideOrders/PurgeOldRideOrders.js";
import { RejectRideOrder } from "../../src/application/rideOrders/RejectRideOrder.js";
import { SubmitRideOrder } from "../../src/application/rideOrders/SubmitRideOrder.js";
import { GetPublicSettings } from "../../src/application/site/GetPublicSettings.js";
import { GetSitemap } from "../../src/application/site/GetSitemap.js";
import { CreateNote } from "../../src/application/notes/CreateNote.js";
import { DeleteNote } from "../../src/application/notes/DeleteNote.js";
import { ListNotes } from "../../src/application/notes/ListNotes.js";
import { UpdateNote } from "../../src/application/notes/UpdateNote.js";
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
import { SharpDiskImageStore } from "../../src/infrastructure/images/SharpDiskImageStore.js";
import { PrismaUnitOfWork } from "../../src/infrastructure/persistence/PrismaUnitOfWork.js";
import { createPrismaClient } from "../../src/infrastructure/persistence/prismaClient.js";
import { BcryptPasswordHasher } from "../../src/infrastructure/security/BcryptPasswordHasher.js";
import { JwtTokenService } from "../../src/infrastructure/security/JwtTokenService.js";
import { ZonedLocalTime } from "../../src/infrastructure/time/ZonedLocalTime.js";
import { FixedClock } from "../application/fakes/FixedClock.js";
import { RecordingEmailSender } from "../application/fakes/RecordingEmailSender.js";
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
  /** Lähetetyt sähköpostit (R7, R12). Annetaan use caseille portin `EmailSender` toteutuksena. */
  emails: RecordingEmailSender;
  /** Luo alun palvelut kuten `npx prisma db seed` (007 O9). */
  seedServices(): Promise<void>;
  /** Poistaa vanhat kyytitilaukset kuten `npm run purge:ride-orders` (R10). */
  purgeRideOrders(): Promise<void>;
  /** Ladatut kuvat levyllä, esim. `blogi/uusi-mersu.webp`, aakkosjärjestyksessä (B7, B11). */
  uploadedFiles(): Promise<string[]>;
  readUpload(path: string): Promise<Buffer>;
  /** Tyhjentää kuvakansion ja korjaa sen `breakUploads`in jäljiltä. */
  resetUploads(): Promise<void>;
  /** Kuvan tallennus epäonnistuu: kansion tilalla on tiedosto (006 H12). */
  breakUploads(): Promise<void>;
  /** Tietokanta hylkää rivien poiston taulusta, kunnes palautettua funktiota kutsutaan (003 H15). */
  failDeletesFrom(table: "shifts"): Promise<() => Promise<void>>;
  /** Montako riviä taulussa on. */
  countRows(table: "ride_orders" | "shifts"): Promise<number>;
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
  options: { now?: string; settings?: Partial<Settings>; trustProxy?: boolean } = {},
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

  const localTime = new ZonedLocalTime("Europe/Helsinki");
  const emails = new RecordingEmailSender();
  // Kuvien väliaikainen kansio: annetaan kuvavarastolle ja `/kuvat`-tarjoilulle (UPLOADS_DIR).
  const uploadsDir = mkdtempSync(join(tmpdir(), "taksimikkeli-uploads-"));
  const imageStore = new SharpDiskImageStore(
    { uploadsDir, maxWidthPx: 1600, webpQuality: 80 },
    logger,
  );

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
      createVehicle: new CreateVehicle({ unitOfWork, settings, imageStore, logger }),
      updateVehicle: new UpdateVehicle({ unitOfWork, settings, imageStore, logger }),
      setVehicleStatus: new SetVehicleStatus({ unitOfWork }),
      deleteVehicle: new DeleteVehicle({ unitOfWork, clock, imageStore, logger }),
      createShift: new CreateShift({ unitOfWork, clock, settings }),
      updateShift: new UpdateShift({ unitOfWork, clock, settings }),
      deleteShift: new DeleteShift({ unitOfWork, clock }),
      getCalendar: new GetCalendar({
        unitOfWork,
        clock,
        settings,
        localTime,
      }),
      getVehiclesOnDuty: new GetVehiclesOnDuty({ unitOfWork, clock }),
      listPosts: new ListPosts({ unitOfWork, settings }),
      publishPost: new PublishPost({ unitOfWork, clock, settings, imageStore, logger }),
      editPost: new EditPost({ unitOfWork, clock, settings, imageStore, logger }),
      deletePost: new DeletePost({ unitOfWork, imageStore, logger }),
      listPublicPosts: new ListPublicPosts({ unitOfWork, settings }),
      getPost: new GetPost({ unitOfWork, settings }),
      createService: new CreateService({ unitOfWork, clock, settings, imageStore, logger }),
      deleteService: new DeleteService({ unitOfWork, imageStore, logger }),
      getServiceBySlug: new GetServiceBySlug({ unitOfWork }),
      listPublicServices: new ListPublicServices({ unitOfWork }),
      listServices: new ListServices({ unitOfWork }),
      reorderServices: new ReorderServices({ unitOfWork }),
      updateService: new UpdateService({ unitOfWork, clock, settings, imageStore, logger }),
      createAnnouncement: new CreateAnnouncement({ unitOfWork, clock, settings }),
      deleteAnnouncement: new DeleteAnnouncement({ unitOfWork }),
      listAnnouncements: new ListAnnouncements({ unitOfWork, clock }),
      updateAnnouncement: new UpdateAnnouncement({ unitOfWork, clock, settings }),
      getFrontPage: new GetFrontPage({ unitOfWork, clock, settings }),
      acceptRideOrder: new AcceptRideOrder({
        unitOfWork,
        clock,
        settings,
        emailSender: emails,
        logger,
      }),
      getRideOrder: new GetRideOrder({ unitOfWork, clock }),
      getRideOrderOptions: new GetRideOrderOptions({ unitOfWork }),
      listRideOrders: new ListRideOrders({ unitOfWork, clock }),
      rejectRideOrder: new RejectRideOrder({
        unitOfWork,
        clock,
        settings,
        emailSender: emails,
        logger,
      }),
      submitRideOrder: new SubmitRideOrder({
        unitOfWork,
        clock,
        settings,
        localTime,
        emailSender: emails,
        logger,
      }),
      getPublicSettings: new GetPublicSettings({ settings }),
      getSitemap: new GetSitemap({ unitOfWork }),
      createNote: new CreateNote({ unitOfWork, clock, settings }),
      deleteNote: new DeleteNote({ unitOfWork }),
      listNotes: new ListNotes({ unitOfWork, settings, localTime }),
      updateNote: new UpdateNote({ unitOfWork, clock, settings }),
    },
    logger,
    cookie: { secure: false },
    timeZone: "Europe/Helsinki",
    trustProxy: options.trustProxy ?? false,
    uploadsDir,
    imageMaxBytes: settings.imageMaxBytes,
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

    emails,

    async seedServices() {
      const result = await new SeedServices({ unitOfWork, clock, settings }).execute();
      if (!result.ok) throw new Error(result.error.message);
    },

    async purgeRideOrders() {
      const purge = new PurgeOldRideOrders({ unitOfWork, clock, settings, localTime });
      const result = await purge.execute();
      if (!result.ok) throw new Error(result.error.message);
    },

    async uploadedFiles() {
      const entries = await readdir(uploadsDir, { recursive: true, withFileTypes: true });
      return entries
        .filter((e) => e.isFile())
        .map((e) => join(e.parentPath, e.name).slice(uploadsDir.length + 1))
        .sort();
    },

    async readUpload(path) {
      return readFile(join(uploadsDir, path));
    },

    async resetUploads() {
      await rm(uploadsDir, { recursive: true, force: true });
      await mkdir(uploadsDir);
    },

    async breakUploads() {
      await rm(uploadsDir, { recursive: true, force: true });
      await writeFile(uploadsDir, "ei kansio");
    },

    async failDeletesFrom(table) {
      await prisma.$executeRawUnsafe(`CREATE OR REPLACE FUNCTION test_fail_delete() RETURNS trigger
        LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'testin virhe'; END $$`);
      await prisma.$executeRawUnsafe(`CREATE TRIGGER test_fail_delete BEFORE DELETE ON "${table}"
        FOR EACH ROW EXECUTE FUNCTION test_fail_delete()`);
      return async () => {
        await prisma.$executeRawUnsafe(`DROP TRIGGER test_fail_delete ON "${table}"`);
      };
    },

    async countRows(table) {
      const rows = await prisma.$queryRawUnsafe<{ count: bigint }[]>(
        `SELECT count(*) AS count FROM "${table}"`,
      );
      return Number(rows[0]?.count ?? 0);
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
      await rm(uploadsDir, { recursive: true, force: true });
      await prisma.$disconnect();
    },
  };
}
