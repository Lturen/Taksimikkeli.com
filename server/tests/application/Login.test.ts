import { beforeEach, describe, expect, it } from "vitest";
import { Login } from "../../src/application/auth/Login.js";
import { LoginAttempts } from "../../src/domain/auth/LoginAttempts.js";
import type { Settings } from "../../src/domain/ports/Settings.js";
import { Email } from "../../src/domain/shared/Email.js";
import type { Role } from "../../src/domain/users/Role.js";
import { User } from "../../src/domain/users/User.js";
import { FakePasswordHasher } from "./fakes/FakePasswordHasher.js";
import { FakeTokenService } from "./fakes/FakeTokenService.js";
import { FixedClock } from "./fakes/FixedClock.js";
import { InMemoryUnitOfWork } from "./fakes/InMemoryUnitOfWork.js";
import { sha256 } from "./fakes/sha256.js";
import { testSettings } from "./fakes/testSettings.js";

/**
 * Use case Login: speksin 001 kirjautuminen ja säännöt J1, J2, K10 ja K3b.
 * Kirjautumisen esto lasketaan kellosta, jota testi siirtää (spec 001 O9).
 */

const GENERIC_ERROR = "Sähköposti tai salasana on väärin.";
const at = (time: string): string => `2027-01-05T${time}:00+02:00`;

let uow: InMemoryUnitOfWork;
let clock: FixedClock;
let hasher: FakePasswordHasher;

function buildLogin(settings: Settings = testSettings()): Login {
  return new Login({
    unitOfWork: uow,
    passwordHasher: hasher,
    tokenService: new FakeTokenService(),
    clock,
    settings,
  });
}

function emailOf(raw: string): Email {
  const result = Email.create(raw, { maxLength: 100 });
  if (!result.ok) throw new Error(`Testin sähköposti on virheellinen: ${raw}`);
  return result.value;
}

/** Lisää käyttäjän suoraan repositorioon. Salasana tiivistetään kuten frontti ja backend yhdessä. */
async function seedUser(input: {
  email: string;
  password: string;
  role?: Role;
  name?: string;
  deletedAt?: Date | null;
}): Promise<User> {
  const user = User.restore({
    id: uow.users.nextId(),
    name: input.name ?? "Matti Virtanen",
    email: emailOf(input.email),
    passwordHash: `fake-bcrypt:${sha256(input.password)}`,
    role: input.role ?? "Admin",
    createdAt: new Date(at("08:00")),
    deletedAt: input.deletedAt ?? null,
  });
  await uow.users.add(user);
  return user;
}

async function failedCount(rawEmail: string): Promise<number> {
  const attempts = await uow.loginAttempts.findByEmailForUpdate(emailOf(rawEmail));
  return attempts ? attempts.failedCount(clock.now()) : 0;
}

async function failTimes(login: Login, rawEmail: string, count: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    await login.execute({ email: rawEmail, password: sha256("väärä-salasana") });
  }
}

beforeEach(() => {
  uow = new InMemoryUnitOfWork();
  clock = new FixedClock(at("10:00"));
  hasher = new FakePasswordHasher();
});

describe("Login – onnistuu", () => {
  it("kirjaa työntekijän sisään ja antaa access- ja refresh-tokenin", async () => {
    const matti = await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    const result = await buildLogin().execute({
      email: "matti@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // spec 001 A1, A4

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.accessToken).not.toBe("");
    expect(result.value.refreshToken).not.toBe("");
    expect(result.value.accessTokenExpiresAt).toEqual(new Date(at("10:15")));
    expect(result.value.user).toEqual({
      id: matti.id,
      name: "Matti Virtanen",
      email: "matti@taksimikkeli.com",
      role: "Admin",
    });
  });

  it("palauttaa SuperAdminin roolin tietokannasta", async () => {
    await seedUser({ email: "mikko@taksimikkeli.com", password: "Pomo-2026", role: "SuperAdmin" });

    const result = await buildLogin().execute({
      email: "mikko@taksimikkeli.com",
      password: sha256("Pomo-2026"),
    }); // spec 001 A2

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.user.role).toBe("SuperAdmin");
  });

  it("ei välitä sähköpostin kirjainkoosta eikä välilyönneistä alussa ja lopussa", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    const result = await buildLogin().execute({
      email: " Matti@Taksimikkeli.com ",
      password: sha256("Taksi-2026"),
    }); // spec 001 A3

    expect(result.ok).toBe(true);
  });

  it("tallentaa refresh-tokenin kirjautumisen yhteydessä", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    await buildLogin().execute({ email: "matti@taksimikkeli.com", password: sha256("Taksi-2026") }); // spec 001 A1

    expect(uow.refreshTokens.all()).toHaveLength(1);
  });

  it("päästää sisään neljän virheen jälkeen ja nollaa laskurin", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    const login = buildLogin();
    await failTimes(login, "matti@taksimikkeli.com", 4);

    const result = await login.execute({
      email: "matti@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // spec 001 A7

    expect(result.ok).toBe(true);
    expect(await failedCount("matti@taksimikkeli.com")).toBe(0); // spec 001 O4
  });

  it("päästää sisään, kun esto on päättynyt kello 10:15", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    const login = buildLogin();
    await failTimes(login, "matti@taksimikkeli.com", 5);

    clock.set(at("10:15"));
    const result = await login.execute({
      email: "matti@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // spec 001 A8

    expect(result.ok).toBe(true);
  });

  it("estää vain sen sähköpostin, jolla yritettiin", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    await seedUser({ email: "liisa@taksimikkeli.com", password: "Liisa-2026", name: "Liisa" });
    const login = buildLogin();
    await failTimes(login, "matti@taksimikkeli.com", 5);

    const result = await login.execute({
      email: "liisa@taksimikkeli.com",
      password: sha256("Liisa-2026"),
    }); // spec 001 A9

    expect(result.ok).toBe(true);
  });

  it("ei pidennä estoa eston aikana tehdyillä yrityksillä", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    const login = buildLogin();
    await failTimes(login, "matti@taksimikkeli.com", 5);

    clock.set(at("10:10"));
    await failTimes(login, "matti@taksimikkeli.com", 3);
    clock.set(at("10:15"));
    const result = await login.execute({
      email: "matti@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // spec 001 O3

    expect(result.ok).toBe(true);
  });
});

describe("Login – hylkää", () => {
  it("hylkää väärän salasanan yleisellä virheellä", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    const result = await buildLogin().execute({
      email: "matti@taksimikkeli.com",
      password: sha256("väärä"),
    }); // spec 001 H1

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("LOGIN_FAILED");
    expect(result.error.message).toBe(GENERIC_ERROR);
  });

  it("antaa tuntemattomalle sähköpostille täsmälleen saman virheen kuin väärälle salasanalle", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    const login = buildLogin();

    const wrongPassword = await login.execute({
      email: "matti@taksimikkeli.com",
      password: sha256("väärä"),
    });
    const unknownEmail = await login.execute({
      email: "tuntematon@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // spec 001 H2, J1

    expect(unknownEmail.ok).toBe(false);
    expect(wrongPassword.ok).toBe(false);
    if (!unknownEmail.ok && !wrongPassword.ok)
      expect(unknownEmail.error).toEqual(wrongPassword.error);
  });

  it("hylkää poistetun käyttäjän oikealla salasanalla yleisellä virheellä", async () => {
    await seedUser({
      email: "matti@taksimikkeli.com",
      password: "Taksi-2026",
      deletedAt: new Date(at("09:00")),
    });

    const result = await buildLogin().execute({
      email: "matti@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // spec 001 H3, K10

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("LOGIN_FAILED");
    expect(result.error.message).toBe(GENERIC_ERROR);
    expect(uow.refreshTokens.all()).toHaveLength(0);
  });

  it("ajaa salasanavertailun myös tuntemattomalle sähköpostille, jottei vastausaika paljasta sitä", async () => {
    await buildLogin().execute({
      email: "tuntematon@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // J1, spec 001 H2

    expect(hasher.verifiedHashes).toEqual([null]);
  });

  it("ajaa salasanavertailun myös poistetulle käyttäjälle", async () => {
    await seedUser({
      email: "matti@taksimikkeli.com",
      password: "Taksi-2026",
      deletedAt: new Date(at("09:00")),
    });

    await buildLogin().execute({ email: "matti@taksimikkeli.com", password: sha256("Taksi-2026") }); // J1, spec 001 H3

    expect(hasher.verifiedHashes).toHaveLength(1);
  });

  it("hylkää virheellisen sähköpostin kasvattamatta laskuria", async () => {
    const result = await buildLogin().execute({ email: "matti@", password: sha256("Taksi-2026") }); // spec 001 H5

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INVALID_EMAIL");
  });

  it("hylkää asetusta pidemmän sähköpostin koodilla INVALID_EMAIL", async () => {
    const result = await buildLogin(testSettings({ emailMaxLength: 30 })).execute({
      email: "matti.virtanen@taksimikkeli.com", // 31 merkkiä
      password: sha256("Taksi-2026"),
    }); // K2, A105, kielto 7

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INVALID_EMAIL");
  });

  it.each([
    ["Taksi-2026", "selväkielinen salasana"], // spec 001 H6
    [`${"a".repeat(63)}g`, "64 merkkiä, joista yksi ei ole heksamerkki"], // spec 001 H7
    ["$2b$12$abcdefghijklmnopqrstuuOw8b0q7eQqHkZ1m2n3o4p5q6r7s8t9u", "vuotanut bcrypt-tiiviste"], // spec 001 H10
  ])("hylkää salasanakentän %j (%s) kasvattamatta laskuria", async (password) => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    const result = await buildLogin().execute({ email: "matti@taksimikkeli.com", password });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("INVALID_REQUEST");
    expect(await failedCount("matti@taksimikkeli.com")).toBe(0); // spec 001: virheellinen pyyntö ei kasvata laskuria
  });

  it("vastaa viidenteen väärään yritykseen vielä yleisellä virheellä", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    const login = buildLogin();
    await failTimes(login, "matti@taksimikkeli.com", 4);

    const fifth = await login.execute({
      email: "matti@taksimikkeli.com",
      password: sha256("väärä"),
    }); // spec 001 O3: esto alkaa viidennestä yrityksestä

    expect(fifth.ok).toBe(false);
    if (!fifth.ok) expect(fifth.error.code).toBe("LOGIN_FAILED");
  });

  it("hylkää oikean salasanan kello 10:14, kun sähköposti estettiin kello 10:00", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    const login = buildLogin();
    await failTimes(login, "matti@taksimikkeli.com", 5);

    clock.set(at("10:14"));
    const result = await login.execute({
      email: "matti@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // spec 001 H8

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("TOO_MANY_ATTEMPTS");
    expect(result.error.details).toEqual({ retryAfterSeconds: 60 });
  });

  it("estää myös sähköpostin, jota järjestelmässä ei ole", async () => {
    const login = buildLogin();
    await failTimes(login, "tuntematon@taksimikkeli.com", 5);

    const sixth = await login.execute({
      email: "tuntematon@taksimikkeli.com",
      password: sha256("mikä-tahansa"),
    }); // spec 001 H9, O5

    expect(sixth.ok).toBe(false);
    if (!sixth.ok) expect(sixth.error.code).toBe("TOO_MANY_ATTEMPTS");
  });

  it("laskee eston kirjainkoosta riippumatta samalle sähköpostille", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    const login = buildLogin();
    await failTimes(login, "MATTI@taksimikkeli.com", 5);

    const result = await login.execute({
      email: "matti@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // J2, K1

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("TOO_MANY_ATTEMPTS");
  });

  it("käyttää asetusten rajaa: kolmen yrityksen asetuksella neljäs hylätään", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    const login = buildLogin(testSettings({ loginMaxFailedAttempts: 3 }));
    await failTimes(login, "matti@taksimikkeli.com", 3);

    const result = await login.execute({
      email: "matti@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // asetustesti (arkkitehtuuri.md, kielto 7)

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("TOO_MANY_ATTEMPTS");
  });

  it("lukee tallennetun eston repositoriosta", async () => {
    await seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    await uow.loginAttempts.save(
      LoginAttempts.restore({
        email: emailOf("matti@taksimikkeli.com"),
        failedCount: 5,
        lockedUntil: new Date(at("10:15")),
      }),
    );

    const result = await buildLogin().execute({
      email: "matti@taksimikkeli.com",
      password: sha256("Taksi-2026"),
    }); // J2: esto säilyy palvelimen uudelleenkäynnistyksen yli

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("TOO_MANY_ATTEMPTS");
  });
});
