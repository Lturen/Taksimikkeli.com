import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sha256 } from "../application/fakes/sha256.js";
import { createTestApp, type TestApp } from "./testApp.js";

/**
 * Speksi 001 – Kirjautuminen, HTTP:n yli oikeaa testikantaa vasten (A83).
 * Reitti ja virhekoodit: rajapinta.md, POST /api/auth/login.
 * Kriteerit samassa järjestyksessä kuin speksissä (arkkitehtuuri.md, Konventiot).
 *
 * Muualla testatut kriteerit:
 * - A5 (lomake lähettää tiivisteen): frontendin salasanatesti (web/tests).
 * - A10, A11, H11–H14 (SuperAdmin-komento): tests/application/CreateSuperAdmin.test.ts
 *   ja tests/cli/createSuperAdminCommand.test.ts.
 */

const GENERIC_ERROR = "Sähköposti tai salasana on väärin.";
const at = (time: string): string => `2027-01-05T${time}:00+02:00`;

let t: TestApp;

function login(email: string, plainPassword: string) {
  return request(t.app)
    .post("/api/auth/login")
    .send({ email, password: sha256(plainPassword) });
}

function loginRaw(body: object) {
  return request(t.app).post("/api/auth/login").send(body);
}

async function failTimes(email: string, count: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    const res = await login(email, "väärä-salasana");
    expect([401, 429]).toContain(res.status);
  }
}

/** Palauttaa refresh-evästeen Set-Cookie-rivin, jos sellainen on. */
function refreshCookie(res: request.Response): string | undefined {
  const raw = res.headers["set-cookie"];
  const cookies: string[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return cookies.find((c) => c.startsWith("refreshToken="));
}

beforeAll(() => {
  t = createTestApp({ now: at("10:00") });
});

beforeEach(async () => {
  await t.resetDatabase();
  t.clock.set(at("10:00"));
  t.logger.lines.length = 0;
});

afterAll(async () => {
  await t.close();
});

describe("spec 001 – onnistuneet tilanteet", () => {
  it("A1: työntekijä kirjautuu ja saa access-tokenin ja refresh-evästeen", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    const res = await login("matti@taksimikkeli.com", "Taksi-2026"); // spec 001 A1

    expect(res.status).toBe(200);
    expect(typeof res.body.accessToken).toBe("string");
    expect(res.body.accessToken.length).toBeGreaterThan(0);
    expect(res.body.accessTokenExpiresAt).toBe("2027-01-05T10:15:00+02:00");
    expect(res.body.user).toMatchObject({
      name: "Matti Virtanen",
      email: "matti@taksimikkeli.com",
      role: "Admin",
    });
    expect(res.body).not.toHaveProperty("refreshToken"); // A84: ei rungossa

    const cookie = refreshCookie(res);
    expect(cookie).toBeDefined();
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\/api\/auth/i);
  });

  it("A2: komentoriviltä luotu SuperAdmin kirjautuu, ja rooli on SuperAdmin", async () => {
    await t.createSuperAdmin({
      name: "Mikko Muttilainen",
      email: "mikko@taksimikkeli.com",
      password: "Pomo-2026",
    });

    const res = await login("mikko@taksimikkeli.com", "Pomo-2026"); // spec 001 A2

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe("SuperAdmin");
  });

  it("A3: sähköpostin kirjainkoolla ja reunojen välilyönneillä ei ole väliä", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    const res = await login(" Matti@Taksimikkeli.com ", "Taksi-2026"); // spec 001 A3

    expect(res.status).toBe(200);
  });

  it("A4: ensimmäinen kirjautuminen ei vaadi salasanan vaihtoa", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    const res = await login("matti@taksimikkeli.com", "Taksi-2026"); // spec 001 A4

    expect(res.status).toBe(200);
    expect(Object.keys(res.body).sort()).toEqual(["accessToken", "accessTokenExpiresAt", "user"]);
  });

  it.todo("A5: lomake lähettää salasanan tiivisteenä – frontendin salasanatesti (web/tests)");

  it("A6: tietokannassa on vain bcrypt-tiiviste", async () => {
    await t.createSuperAdmin({
      name: "Mikko Muttilainen",
      email: "mikko@taksimikkeli.com",
      password: "Pomo-2026",
    });

    const row = await t.findUser("mikko@taksimikkeli.com"); // spec 001 A6, K4

    expect(row?.passwordHash).toMatch(/^\$2[aby]\$\d{2}\$.{53}$/);
    expect(row?.passwordHash).not.toContain("Pomo-2026");
    expect(row?.passwordHash).not.toContain(sha256("Pomo-2026"));
  });

  it("A7: neljä virhettä ei estä, ja oikea salasana nollaa laskurin", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    await failTimes("matti@taksimikkeli.com", 4);

    const ok = await login("matti@taksimikkeli.com", "Taksi-2026"); // spec 001 A7
    expect(ok.status).toBe(200);

    await failTimes("matti@taksimikkeli.com", 4); // laskuri alkoi alusta (O4)
    expect((await login("matti@taksimikkeli.com", "Taksi-2026")).status).toBe(200);
  });

  it("A8: esto päättyy kello 10:15", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    await failTimes("matti@taksimikkeli.com", 5);

    t.clock.set(at("10:15"));
    const res = await login("matti@taksimikkeli.com", "Taksi-2026"); // spec 001 A8

    expect(res.status).toBe(200);
  });

  it("A9: esto koskee vain yhtä sähköpostia", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    await t.seedUser({ email: "liisa@taksimikkeli.com", password: "Liisa-2026", name: "Liisa" });
    await failTimes("matti@taksimikkeli.com", 5);

    const res = await login("liisa@taksimikkeli.com", "Liisa-2026"); // spec 001 A9

    expect(res.status).toBe(200);
  });
});

describe("spec 001 – hylkäykset", () => {
  it("H1: väärä salasana → 401 LOGIN_FAILED yleisellä virheellä", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    const res = await login("matti@taksimikkeli.com", "väärä"); // spec 001 H1

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ code: "LOGIN_FAILED", message: GENERIC_ERROR });
    expect(refreshCookie(res)).toBeUndefined();
  });

  it("H2: tuntematon sähköposti saa täsmälleen saman vastauksen kuin H1", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    const wrongPassword = await login("matti@taksimikkeli.com", "väärä");
    const unknown = await login("tuntematon@taksimikkeli.com", "Taksi-2026"); // spec 001 H2, J1

    expect(unknown.status).toBe(wrongPassword.status);
    expect(unknown.body).toEqual(wrongPassword.body);
  });

  it("H3: poistettu käyttäjä → 401 LOGIN_FAILED", async () => {
    await t.seedUser({
      email: "matti@taksimikkeli.com",
      password: "Taksi-2026",
      deletedAt: new Date(at("09:00")),
    });

    const res = await login("matti@taksimikkeli.com", "Taksi-2026"); // spec 001 H3, K10

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ code: "LOGIN_FAILED", message: GENERIC_ERROR });
  });

  it.each([
    [{ password: sha256("Taksi-2026") }, "sähköposti puuttuu"],
    [{ email: "matti@taksimikkeli.com" }, "salasana puuttuu"],
    [{}, "molemmat puuttuvat"],
    [{ email: 123, password: sha256("Taksi-2026") }, "sähköposti ei ole merkkijono"],
  ])("H4: %j (%s) → 400 INVALID_REQUEST", async (body, _reason) => {
    const res = await loginRaw(body); // spec 001 H4

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_REQUEST");
  });

  it("H5: sähköposti `matti@` → 422 INVALID_EMAIL", async () => {
    const res = await login("matti@", "Taksi-2026"); // spec 001 H5

    expect(res.status).toBe(422);
    expect(res.body.code).toBe("INVALID_EMAIL");
  });

  it("H6: selväkielinen salasana → 400 INVALID_REQUEST, eikä arvo päädy lokiin", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

    const res = await loginRaw({ email: "matti@taksimikkeli.com", password: "Taksi-2026" }); // spec 001 H6

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_REQUEST");
    expect(JSON.stringify(res.body)).not.toContain("Taksi-2026");
    expect(t.logger.text()).not.toContain("Taksi-2026");
  });

  it("H7: 64 merkkiä, joista yksi on `g` → 400 INVALID_REQUEST", async () => {
    const res = await loginRaw({
      email: "matti@taksimikkeli.com",
      password: `${"a".repeat(63)}g`,
    }); // spec 001 H7

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_REQUEST");
  });

  it("H4–H7 eivät kasvata epäonnistuneiden yritysten laskuria", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    for (let i = 0; i < 5; i++) {
      await loginRaw({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    }

    const res = await login("matti@taksimikkeli.com", "Taksi-2026"); // spec 001, H-taulukon alla

    expect(res.status).toBe(200);
  });

  it("H8: viiden virheen jälkeen oikea salasana kello 10:14 → 429 TOO_MANY_ATTEMPTS", async () => {
    await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
    await failTimes("matti@taksimikkeli.com", 5);

    t.clock.set(at("10:14"));
    const res = await login("matti@taksimikkeli.com", "Taksi-2026"); // spec 001 H8

    expect(res.status).toBe(429);
    expect(res.body.code).toBe("TOO_MANY_ATTEMPTS");
    expect(res.body.details).toEqual({ retryAfterSeconds: 60 });
    expect(refreshCookie(res)).toBeUndefined();
  });

  it("H9: tuntematon sähköposti estetään samalla virheellä kuin H8", async () => {
    await failTimes("tuntematon@taksimikkeli.com", 5);

    const res = await login("tuntematon@taksimikkeli.com", "mikä-tahansa"); // spec 001 H9, O5

    expect(res.status).toBe(429);
    expect(res.body.code).toBe("TOO_MANY_ATTEMPTS");
  });

  it("H10: vuotanut bcrypt-tiiviste salasanana hylätään", async () => {
    await t.createSuperAdmin({
      name: "Mikko Muttilainen",
      email: "mikko@taksimikkeli.com",
      password: "Pomo-2026",
    });
    const leaked = (await t.findUser("mikko@taksimikkeli.com"))?.passwordHash ?? "";

    const res = await loginRaw({ email: "mikko@taksimikkeli.com", password: leaked }); // spec 001 H10, K3b, K4

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_REQUEST");
  });
});

describe("spec 001 – rinnakkaisuus", () => {
  it.each(["matti@taksimikkeli.com", "tuntematon@taksimikkeli.com"])(
    "J2: kymmenestä samanaikaisesta väärästä yrityksestä vain viisi tarkistetaan (%s)",
    async (email) => {
      await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });

      const responses = await Promise.all(
        Array.from({ length: 10 }, () => login(email, "väärä-salasana")),
      ); // spec 001 H8, H9, O5

      const statuses = responses.map((r) => r.status).sort();
      expect(statuses).toEqual([...Array(5).fill(401), ...Array(5).fill(429)]);
      expect((await login(email, "Taksi-2026")).status).toBe(429);
    },
  );
});

describe("spec 001 – tietosuoja", () => {
  it("vastaus ei sisällä salasanan tiivistettä eikä frontin tiivistettä", async () => {
    await t.createSuperAdmin({
      name: "Mikko Muttilainen",
      email: "mikko@taksimikkeli.com",
      password: "Pomo-2026",
    });
    const stored = (await t.findUser("mikko@taksimikkeli.com"))?.passwordHash ?? "";

    const res = await login("mikko@taksimikkeli.com", "Pomo-2026"); // arkkitehtuuri.md, tietosuojatesti

    const body = JSON.stringify(res.body);
    expect(body).not.toContain(stored);
    expect(body).not.toContain(sha256("Pomo-2026"));
    expect(body).not.toMatch(/passwordHash/i);
    expect(t.logger.text()).not.toContain(stored);
    expect(t.logger.text()).not.toContain(sha256("Pomo-2026"));
  });
});
