import { beforeEach, describe, expect, it } from "vitest";
import { CreateSuperAdmin } from "../../src/application/users/CreateSuperAdmin.js";
import { Email } from "../../src/domain/shared/Email.js";
import { User } from "../../src/domain/users/User.js";
import { FakePasswordHasher } from "./fakes/FakePasswordHasher.js";
import { FixedClock } from "./fakes/FixedClock.js";
import { InMemoryUnitOfWork } from "./fakes/InMemoryUnitOfWork.js";
import { sha256 } from "./fakes/sha256.js";
import { testSettings } from "./fakes/testSettings.js";

/**
 * Use case CreateSuperAdmin, jota komento `npm run create-superadmin` kutsuu (K7, spec 001 O8, O10).
 * Komento kysyy salasanan, tarkistaa sen pituuden (K3) ja tiivistää sen SHA-256:lla kuten frontti.
 * Use case saa siis 64 heksamerkin tiivisteen, ja se tiivistää sen vielä bcryptillä (K4).
 * Pituuden testit (001 A11, H12): tests/cli/createSuperAdminCommand.test.ts (A107).
 */

let uow: InMemoryUnitOfWork;
let clock: FixedClock;

function buildCreateSuperAdmin(): CreateSuperAdmin {
  return new CreateSuperAdmin({
    unitOfWork: uow,
    passwordHasher: new FakePasswordHasher(),
    clock,
    settings: testSettings(),
  });
}

function emailOf(raw: string): Email {
  const result = Email.create(raw, { maxLength: 100 });
  if (!result.ok) throw new Error(`Testin sähköposti on virheellinen: ${raw}`);
  return result.value;
}

async function userByEmail(raw: string): Promise<User | null> {
  return uow.users.findByEmail(emailOf(raw));
}

const mikko = {
  name: "Mikko Muttilainen",
  email: "mikko@taksimikkeli.com",
  password: sha256("Pomo-2026"),
};

beforeEach(() => {
  uow = new InMemoryUnitOfWork();
  clock = new FixedClock("2027-01-05T10:00:00+02:00");
});

describe("CreateSuperAdmin – onnistuu", () => {
  it("luo SuperAdminin annetuilla tiedoilla", async () => {
    const result = await buildCreateSuperAdmin().execute(mikko); // spec 001 A2, K7

    expect(result.ok).toBe(true);
    const saved = await userByEmail("mikko@taksimikkeli.com");
    expect(saved?.role).toBe("SuperAdmin");
    expect(saved?.name).toBe("Mikko Muttilainen");
    expect(saved?.createdAt).toEqual(clock.now());
    expect(saved?.deletedAt).toBeNull();
  });

  it("tallentaa vain tiivistäjän tuottaman tiivisteen, ei frontin SHA-256:ta sellaisenaan", async () => {
    await buildCreateSuperAdmin().execute(mikko); // spec 001 A6, K4

    const saved = await userByEmail("mikko@taksimikkeli.com");
    expect(saved?.passwordHash).toBe(`fake-bcrypt:${mikko.password}`);
    expect(saved?.passwordHash).not.toBe(mikko.password);
  });

  it("siistii nimen ja sähköpostin välilyönnit ja tallentaa sähköpostin pienillä kirjaimilla", async () => {
    await buildCreateSuperAdmin().execute({
      ...mikko,
      name: "  Mikko Muttilainen ",
      email: " Mikko@Taksimikkeli.com ",
    }); // spec 001 O7, K1

    const saved = uow.users.all()[0];
    expect(saved?.name).toBe("Mikko Muttilainen");
    expect(saved?.email.value).toBe("mikko@taksimikkeli.com");
  });

  it("luo toisen SuperAdminin muuttamatta ensimmäistä", async () => {
    const create = buildCreateSuperAdmin();
    await create.execute(mikko);
    const before = await userByEmail("mikko@taksimikkeli.com");

    const result = await create.execute({
      name: "Toinen Pomo",
      email: "toinen@taksimikkeli.com",
      password: sha256("Toinen-2026"),
    }); // spec 001 A10

    expect(result.ok).toBe(true);
    const after = await userByEmail("mikko@taksimikkeli.com");
    expect(after?.passwordHash).toBe(before?.passwordHash);
    expect(after?.name).toBe(before?.name);
    expect(after?.role).toBe("SuperAdmin");
    expect((await userByEmail("toinen@taksimikkeli.com"))?.role).toBe("SuperAdmin");
  });

  it("ei rajoita SuperAdminien määrää kahteen", async () => {
    const create = buildCreateSuperAdmin();
    for (const name of ["eka", "toka", "kolmas"]) {
      const result = await create.execute({
        name,
        email: `${name}@taksimikkeli.com`,
        password: sha256(`${name}-salasana`),
      }); // spec 001 O11
      expect(result.ok).toBe(true);
    }

    expect(uow.users.all()).toHaveLength(3);
  });
});

describe("CreateSuperAdmin – hylkää", () => {
  it("hylkää puuttuvan nimen eikä luo käyttäjää", async () => {
    const result = await buildCreateSuperAdmin().execute({ ...mikko, name: "   " }); // spec 001 H11

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("FIELD_INVALID");
      expect(result.error.details).toMatchObject({ field: "name", reason: "required" });
    }
    expect(uow.users.all()).toHaveLength(0);
  });

  it("hylkää liian pitkän nimen asetuksen mukaan", async () => {
    const result = await buildCreateSuperAdmin().execute({ ...mikko, name: "a".repeat(101) }); // 003 O3, kielto 7

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("FIELD_INVALID");
      expect(result.error.details).toMatchObject({ field: "name", reason: "tooLong", max: 100 });
    }
  });

  it("hylkää puuttuvan sähköpostin eikä luo käyttäjää", async () => {
    const result = await buildCreateSuperAdmin().execute({ ...mikko, email: "" }); // spec 001 H11

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INVALID_EMAIL");
    expect(uow.users.all()).toHaveLength(0);
  });

  it("hylkää puuttuvan salasanan eikä luo käyttäjää", async () => {
    const result = await buildCreateSuperAdmin().execute({ ...mikko, password: "" }); // spec 001 H11

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INVALID_REQUEST");
    expect(uow.users.all()).toHaveLength(0);
  });

  it("hylkää käytössä olevan sähköpostin eikä muuta olemassa olevaa käyttäjää", async () => {
    const create = buildCreateSuperAdmin();
    await create.execute(mikko);
    const before = await userByEmail("mikko@taksimikkeli.com");

    const result = await create.execute({
      name: "Joku Muu",
      email: "MIKKO@taksimikkeli.com",
      password: sha256("Uusi-2026"),
    }); // spec 001 H13, K1

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("EMAIL_TAKEN");
    const after = await userByEmail("mikko@taksimikkeli.com");
    expect(after?.passwordHash).toBe(before?.passwordHash);
    expect(after?.name).toBe("Mikko Muttilainen");
    expect(uow.users.all()).toHaveLength(1);
  });

  it("hylkää poistetun työntekijän sähköpostin eikä muuta tämän roolia", async () => {
    await uow.users.add(
      User.restore({
        id: uow.users.nextId(),
        name: "Matti Virtanen",
        email: emailOf("matti@taksimikkeli.com"),
        passwordHash: "fake-bcrypt:vanha",
        role: "Admin",
        createdAt: new Date("2026-06-01T08:00:00+03:00"),
        deletedAt: new Date("2026-12-01T08:00:00+02:00"),
      }),
    );

    const result = await buildCreateSuperAdmin().execute({
      ...mikko,
      email: "matti@taksimikkeli.com",
    }); // spec 001 H13, K1, A15

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("EMAIL_TAKEN");
    const matti = await userByEmail("matti@taksimikkeli.com");
    expect(matti?.role).toBe("Admin");
    expect(matti?.passwordHash).toBe("fake-bcrypt:vanha");
  });

  it("hylkää yli 100 merkin sähköpostin", async () => {
    const email = `${"a".repeat(50)}@${"b".repeat(46)}.com`; // 101 merkkiä

    const result = await buildCreateSuperAdmin().execute({ ...mikko, email }); // K2, A105

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INVALID_EMAIL");
    expect(uow.users.all()).toHaveLength(0);
  });

  it("hylkää virheellisen sähköpostin", async () => {
    const result = await buildCreateSuperAdmin().execute({ ...mikko, email: "matti@" }); // spec 001 H14

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INVALID_EMAIL");
    expect(uow.users.all()).toHaveLength(0);
  });
});
