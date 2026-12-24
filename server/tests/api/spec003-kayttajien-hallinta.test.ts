import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sha256 } from "../application/fakes/sha256.js";
import { ApiClient } from "./apiClient.js";
import { createTestApp, type TestApp } from "./testApp.js";

/**
 * Speksi 003 – Käyttäjien hallinta, HTTP:n yli oikeaa testikantaa vasten (A83).
 * Reitit: rajapinta.md, /api/users, PUT /api/me/password ja PUT /api/me/email.
 *
 * Muualla testatut kriteerit:
 * - H7 (salasanan pituus): frontend (web/tests); komennolle tests/cli/.
 *
 * A3, A10 ja H15 tarvitsevat vuorot (005) ja blogin (006), joten ne ovat lopussa omana osionaan.
 */

const MIKKO = "mikko@taksimikkeli.com";
const MATTI = "matti@taksimikkeli.com";
const at = (time: string): string => `2027-01-04T${time}:00+02:00`;

let t: TestApp;

interface Session {
  accessToken: string;
  cookie: string;
}

function cookieOf(res: request.Response): string {
  const raw: unknown = res.headers["set-cookie"];
  const lines: string[] = Array.isArray(raw) ? raw : [];
  const line = lines.find((c) => c.startsWith("refreshToken="));
  if (!line) throw new Error("Vastauksessa ei ole refresh-evästettä");
  return line.split(";")[0] ?? "";
}

function tryLogin(email: string, password = "Taksi-2026") {
  return request(t.app)
    .post("/api/auth/login")
    .send({ email, password: sha256(password) });
}

async function login(email: string, password = "Taksi-2026"): Promise<Session> {
  const res = await tryLogin(email, password);
  expect(res.status).toBe(200);
  return { accessToken: res.body.accessToken, cookie: cookieOf(res) };
}

function refresh(cookie: string) {
  return request(t.app).post("/api/auth/refresh").set("Cookie", cookie);
}

type Method = "get" | "post" | "put" | "delete";

function call(session: Session | null, method: Method, path: string, body?: object) {
  const req = request(t.app)[method](path);
  if (session) req.set("Authorization", `Bearer ${session.accessToken}`);
  return body ? req.send(body) : req;
}

async function idOf(email: string): Promise<string> {
  const user = await t.findUser(email);
  if (!user) throw new Error(`Käyttäjää ei ole: ${email}`);
  return user.id;
}

const newUser = (overrides: object = {}) => ({
  name: "Liisa Laine",
  email: "liisa@taksimikkeli.com",
  password: sha256("Liisa-2026"),
  ...overrides,
});

const passwordChange = (current: string, next = "Uusi-2027") => ({
  currentPassword: sha256(current),
  newPassword: sha256(next),
});

beforeAll(() => {
  t = createTestApp({ now: at("10:00") });
});

beforeEach(async () => {
  await t.resetDatabase();
  t.clock.set(at("10:00"));
  t.logger.lines.length = 0;
  await t.seedUser({ email: MIKKO, password: "Taksi-2026", role: "SuperAdmin", name: "Mikko" });
  await t.seedUser({ email: MATTI, password: "Taksi-2026" });
});

afterAll(async () => {
  await t.close();
});

describe("spec 003 – onnistuneet tilanteet", () => {
  it("A1: SuperAdmin lisää työntekijän, joka voi kirjautua heti", async () => {
    const mikko = await login(MIKKO);

    const res = await call(
      mikko,
      "post",
      "/api/users",
      newUser({ email: "Liisa@taksimikkeli.com" }),
    ); // spec 003 A1

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(String),
      name: "Liisa Laine",
      email: "liisa@taksimikkeli.com",
      role: "Admin",
      createdAt: "2027-01-04T10:00:00+02:00",
      canEdit: true,
      canDelete: true,
    });
    expect((await tryLogin("liisa@taksimikkeli.com", "Liisa-2026")).status).toBe(200);
  });

  it("A2: listalla ovat kaikki paitsi poistettu, ilman tiivisteitä", async () => {
    await t.seedUser({
      email: "arto@taksimikkeli.com",
      password: "x",
      role: "SuperAdmin",
      name: "Arto",
    });
    await t.seedUser({ email: "oili@taksimikkeli.com", password: "x", name: "Öili" });
    await t.seedUser({
      email: "vanha@taksimikkeli.com",
      password: "x",
      name: "Poistettu",
      deletedAt: new Date(at("09:00")),
    });

    const res = await call(await login(MIKKO), "get", "/api/users"); // spec 003 A2

    expect(res.status).toBe(200);
    expect(res.body.map((u: { name: string }) => u.name)).toEqual([
      "Arto",
      "Matti Virtanen",
      "Mikko",
      "Öili",
    ]);
    expect(res.body[0]).toMatchObject({ role: "SuperAdmin", canEdit: false, canDelete: false });
    expect(JSON.stringify(res.body)).not.toMatch(/password|\$2[aby]\$/i);
  });

  it("A3: poistettu työntekijä poistuu listalta, mutta rivi ja nimi säilyvät", async () => {
    const mikko = await login(MIKKO);

    const res = await call(mikko, "delete", `/api/users/${await idOf(MATTI)}`); // spec 003 A3

    expect(res.status).toBe(204);
    const list = await call(mikko, "get", "/api/users");
    expect(list.body.map((u: { name: string }) => u.name)).toEqual(["Mikko"]);
    const row = await t.findUser(MATTI);
    expect(row?.isDeleted).toBe(true);
    expect(row?.name).toBe("Matti Virtanen");
  });

  it("A4: poisto katkaisee pääsyn heti", async () => {
    const phone = await login(MATTI);
    await call(await login(MIKKO), "delete", `/api/users/${await idOf(MATTI)}`);

    const res = await call(phone, "get", "/api/me"); // spec 003 A4

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
    expect((await refresh(phone.cookie)).status).toBe(401);
    expect((await tryLogin(MATTI)).body.code).toBe("LOGIN_FAILED");
  });

  it("A5: oman salasanan vaihto pitää tämän laitteen kirjautuneena", async () => {
    const phone = await login(MATTI);
    const computer = await login(MATTI);

    const res = await call(computer, "put", "/api/me/password", passwordChange("Taksi-2026")); // spec 003 A5

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(MATTI);
    expect(res.body).not.toHaveProperty("refreshToken"); // A84
    expect((await refresh(phone.cookie)).status).toBe(401);
    expect((await refresh(cookieOf(res))).status).toBe(200);
    expect((await tryLogin(MATTI, "Taksi-2026")).status).toBe(401);
    expect((await tryLogin(MATTI, "Uusi-2027")).status).toBe(200);
  });

  it("A6: SuperAdmin asettaa työntekijälle uuden salasanan", async () => {
    const phone = await login(MATTI);

    const res = await call(await login(MIKKO), "put", `/api/users/${await idOf(MATTI)}/password`, {
      newPassword: sha256("Uusi-2027"),
    }); // spec 003 A6

    expect(res.status).toBe(204);
    expect((await refresh(phone.cookie)).status).toBe(401);
    expect((await tryLogin(MATTI, "Taksi-2026")).status).toBe(401);
    expect((await tryLogin(MATTI, "Uusi-2027")).status).toBe(200);
  });

  it("A7: uusi salasana poistaa eston", async () => {
    for (let i = 0; i < 5; i++) await tryLogin(MATTI, "vaara");
    expect((await tryLogin(MATTI)).status).toBe(429);

    await call(await login(MIKKO), "put", `/api/users/${await idOf(MATTI)}/password`, {
      newPassword: sha256("Uusi-2027"),
    }); // spec 003 A7

    expect((await tryLogin(MATTI, "Uusi-2027")).status).toBe(200);
  });

  it("A8: komento vaihtaa SuperAdminin salasanan ja poistaa eston", async () => {
    const before = await login(MIKKO);
    for (let i = 0; i < 5; i++) await tryLogin(MIKKO, "vaara");

    await t.resetSuperAdminPassword({ email: MIKKO, password: "Uusi-2027" }); // spec 003 A8

    expect((await tryLogin(MIKKO, "Uusi-2027")).status).toBe(200);
    expect((await refresh(before.cookie)).status).toBe(401);
  });

  it.each([1, 100])("A9: %i merkin nimi kelpaa", async (length) => {
    const res = await call(
      await login(MIKKO),
      "post",
      "/api/users",
      newUser({ name: "a".repeat(length) }),
    ); // spec 003 A9 (salasanan pituus: frontend)

    expect(res.status).toBe(201);
  });

  it("A11: työntekijän tietojen muokkaus ei katkaise istuntoa", async () => {
    const phone = await login(MATTI);

    const res = await call(await login(MIKKO), "put", `/api/users/${await idOf(MATTI)}`, {
      name: "Matti Vuori",
      email: "matti.v@taksimikkeli.com",
    }); // spec 003 A11

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: "Matti Vuori", email: "matti.v@taksimikkeli.com" });
    expect((await call(phone, "get", "/api/me")).body.name).toBe("Matti Vuori");
    expect((await refresh(phone.cookie)).status).toBe(200);
    expect((await tryLogin(MATTI)).status).toBe(401);
    expect((await tryLogin("matti.v@taksimikkeli.com")).status).toBe(200);
  });

  it("A12: oikea nykyinen salasana nollaa laskurin", async () => {
    const matti = await login(MATTI);
    for (let i = 0; i < 4; i++) {
      await call(matti, "put", "/api/me/password", passwordChange("vaara"));
    }

    const res = await call(matti, "put", "/api/me/password", passwordChange("Taksi-2026")); // spec 003 A12

    expect(res.status).toBe(200);
    expect((await tryLogin(MATTI, "vaara")).status).toBe(401);
    expect((await tryLogin(MATTI, "Uusi-2027")).status).toBe(200);
  });

  it("A13: SuperAdmin vaihtaa oman sähköpostinsa", async () => {
    const mikko = await login(MIKKO);

    const res = await call(mikko, "put", "/api/me/email", {
      currentPassword: sha256("Taksi-2026"),
      newEmail: "Pomo@taksimikkeli.com",
    }); // spec 003 A13

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: await idOf("pomo@taksimikkeli.com"),
      name: "Mikko",
      email: "pomo@taksimikkeli.com",
      role: "SuperAdmin",
    });
    expect((await refresh(mikko.cookie)).status).toBe(200);
    expect((await tryLogin(MIKKO)).status).toBe(401);
    expect((await tryLogin("pomo@taksimikkeli.com")).status).toBe(200);
  });
});

describe("spec 003 – hylkäykset", () => {
  /** Kaikki SuperAdminin toiminnot kelvollisilla pyynnöillä (H1, H2). */
  const adminCalls: [Method, string, object?][] = [
    ["get", "/api/users"],
    ["post", "/api/users", newUser()],
    ["put", "/api/users/{id}", { name: "Matti Vuori", email: MATTI }],
    ["delete", "/api/users/{id}"],
    ["put", "/api/users/{id}/password", { newPassword: sha256("Uusi-2027") }],
  ];

  it.each(adminCalls)("H1: työntekijä kutsuu %s %s → 403 FORBIDDEN", async (method, path, body) => {
    const id = await idOf(MATTI);

    const res = await call(await login(MATTI), method, path.replace("{id}", id), body); // spec 003 H1

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("FORBIDDEN");
    expect((await t.findUser(MATTI))?.isDeleted).toBe(false);
  });

  it("H1: rooli luetaan tietokannasta, ei tokenista (002 A8, J4)", async () => {
    const mikko = await login(MIKKO);
    await t.changeRole(MIKKO, "Admin");

    const res = await call(mikko, "post", "/api/users", newUser()); // spec 002 A8

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("FORBIDDEN");
  });

  it.each([
    ...adminCalls,
    ["put", "/api/me/password", passwordChange("Taksi-2026")] as [Method, string, object],
    ["put", "/api/me/email", { currentPassword: sha256("x"), newEmail: "a@b.fi" }] as [
      Method,
      string,
      object,
    ],
  ])("H2: kirjautumaton kutsuu %s %s → 401 AUTH_REQUIRED", async (method, path, body) => {
    const id = await idOf(MATTI);

    const res = await call(null, method, path.replace("{id}", id), body); // spec 003 H2

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
  });

  it("H3: käytössä oleva sähköposti → 409 EMAIL_TAKEN", async () => {
    const res = await call(
      await login(MIKKO),
      "post",
      "/api/users",
      newUser({ email: "MATTI@taksimikkeli.com" }),
    ); // spec 003 H3

    expect(res.status).toBe(409);
    expect(res.body.code).toBe("EMAIL_TAKEN");
  });

  it("H4: poistetun käyttäjän sähköposti → 409 EMAIL_TAKEN", async () => {
    await t.deleteUser(MATTI);

    const res = await call(await login(MIKKO), "post", "/api/users", newUser({ email: MATTI })); // spec 003 H4

    expect(res.status).toBe(409);
    expect(res.body.code).toBe("EMAIL_TAKEN");
  });

  it("H5: virheellinen sähköposti → 422 INVALID_EMAIL", async () => {
    const res = await call(await login(MIKKO), "post", "/api/users", newUser({ email: "matti@" })); // spec 003 H5

    expect(res.status).toBe(422);
    expect(res.body.code).toBe("INVALID_EMAIL");
  });

  it.each(["", "   ", "a".repeat(101)])("H6: nimi %j → 422 FIELD_INVALID", async (name) => {
    const res = await call(await login(MIKKO), "post", "/api/users", newUser({ name })); // spec 003 H6

    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ code: "FIELD_INVALID", details: { field: "name" } });
  });

  it("H6: nimi puuttuu pyynnöstä → 400 INVALID_REQUEST", async () => {
    const res = await call(await login(MIKKO), "post", "/api/users", newUser({ name: undefined })); // spec 003 H6, rajapinta.md: puuttuva kenttä

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_REQUEST");
  });

  it.todo("H7: 7 tai 129 merkin salasana hylätään lomakkeella – web/tests/auth/passwords.test.tsx");

  it("H8: salasana ei ole tiiviste → 400 INVALID_REQUEST, eikä arvo päädy lokiin", async () => {
    const mikko = await login(MIKKO);
    const id = await idOf(MATTI);
    const plain = "Selvakielinen-2026";

    const responses = [
      await call(mikko, "post", "/api/users", newUser({ password: plain })),
      await call(mikko, "put", `/api/users/${id}/password`, { newPassword: plain }),
      await call(mikko, "put", "/api/me/password", {
        currentPassword: sha256("Taksi-2026"),
        newPassword: plain,
      }),
    ]; // spec 003 H8

    for (const res of responses) {
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_REQUEST");
      expect(JSON.stringify(res.body)).not.toContain(plain);
    }
    expect(t.logger.text()).not.toContain(plain);
  });

  it("H9: pyynnön rooli ohitetaan, ja käyttäjä saa roolin Admin", async () => {
    const res = await call(
      await login(MIKKO),
      "post",
      "/api/users",
      newUser({ role: "SuperAdmin" }),
    ); // spec 003 H9

    expect(res.status).toBe(201);
    expect(res.body.role).toBe("Admin");
    expect((await t.findUser("liisa@taksimikkeli.com"))?.role).toBe("Admin");
  });

  describe("toinen SuperAdmin", () => {
    const ARTO = "arto@taksimikkeli.com";

    beforeEach(async () => {
      await t.seedUser({ email: ARTO, password: "Taksi-2026", role: "SuperAdmin", name: "Arto" });
    });

    it.each([MIKKO, ARTO])("H10: %s poistetaan → 403 SUPERADMIN_PROTECTED", async (email) => {
      const res = await call(await login(MIKKO), "delete", `/api/users/${await idOf(email)}`); // spec 003 H10

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("SUPERADMIN_PROTECTED");
      expect((await t.findUser(email))?.isDeleted).toBe(false);
    });

    it("H16: toisen SuperAdminin salasana → 403 SUPERADMIN_PROTECTED", async () => {
      const res = await call(await login(MIKKO), "put", `/api/users/${await idOf(ARTO)}/password`, {
        newPassword: sha256("Uusi-2027"),
      }); // spec 003 H16

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("SUPERADMIN_PROTECTED");
      expect((await tryLogin(ARTO)).status).toBe(200);
    });

    it.each([MIKKO, ARTO])("H17: %s muokataan → 403 SUPERADMIN_PROTECTED", async (email) => {
      const res = await call(await login(MIKKO), "put", `/api/users/${await idOf(email)}`, {
        name: "Uusi Nimi",
        email,
      }); // spec 003 H17

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("SUPERADMIN_PROTECTED");
    });
  });

  it("H11: oma salasana ilman nykyistä → 403 OWN_PASSWORD_REQUIRES_CURRENT", async () => {
    const res = await call(await login(MIKKO), "put", `/api/users/${await idOf(MIKKO)}/password`, {
      newPassword: sha256("Uusi-2027"),
    }); // spec 003 H11

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("OWN_PASSWORD_REQUIRES_CURRENT");
  });

  it("H12: väärä nykyinen salasana → 422, istunnot säilyvät", async () => {
    const matti = await login(MATTI);

    const res = await call(matti, "put", "/api/me/password", passwordChange("vaara")); // spec 003 H12

    expect(res.status).toBe(422);
    expect(res.body.code).toBe("WRONG_CURRENT_PASSWORD");
    expect((await refresh(matti.cookie)).status).toBe(200);
    expect((await tryLogin(MATTI)).status).toBe(200);
  });

  it.each(["poistettu", "tuntematon", "ei-uuid"])(
    "H13: %s käyttäjä → 404 USER_NOT_FOUND",
    async (kind) => {
      const mikko = await login(MIKKO);
      const ids: Record<string, string> = {
        poistettu: await idOf(MATTI),
        tuntematon: "00000000-0000-4000-8000-000000000999",
        "ei-uuid": "abc",
      };
      await t.deleteUser(MATTI);
      const path = `/api/users/${ids[kind]}`;

      const responses = [
        await call(mikko, "delete", path),
        await call(mikko, "put", path, { name: "Matti", email: MATTI }),
        await call(mikko, "put", `${path}/password`, { newPassword: sha256("Uusi-2027") }),
      ]; // spec 003 H13

      for (const res of responses) {
        expect(res.status).toBe(404);
        expect(res.body.code).toBe("USER_NOT_FOUND");
      }
    },
  );

  it("H14: sama sähköposti kahdessa samanaikaisessa lisäyksessä → vain toinen onnistuu", async () => {
    const mikko = await login(MIKKO);

    const responses = await Promise.all([
      call(mikko, "post", "/api/users", newUser()),
      call(mikko, "post", "/api/users", newUser()),
    ]); // spec 003 H14

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(responses.find((r) => r.status === 409)?.body.code).toBe("EMAIL_TAKEN");
  });

  it.each([false, true])(
    "H18: sähköpostiksi toisen osoite (poistettu: %s) → 409 EMAIL_TAKEN",
    async (deleted) => {
      await t.seedUser({ email: "liisa@taksimikkeli.com", password: "x" });
      if (deleted) await t.deleteUser("liisa@taksimikkeli.com");

      const res = await call(await login(MIKKO), "put", `/api/users/${await idOf(MATTI)}`, {
        name: "Matti Virtanen",
        email: "Liisa@taksimikkeli.com",
      }); // spec 003 H18

      expect(res.status).toBe(409);
      expect(res.body.code).toBe("EMAIL_TAKEN");
    },
  );

  it.each([
    [{ name: "Matti", email: "matti@" }, "INVALID_EMAIL"],
    [{ name: "   ", email: MATTI }, "FIELD_INVALID"],
  ])("H19: muokkaus %j → 422 %s", async (body, code) => {
    const res = await call(await login(MIKKO), "put", `/api/users/${await idOf(MATTI)}`, body); // spec 003 H19

    expect(res.status).toBe(422);
    expect(res.body.code).toBe(code);
  });

  it("H20: viiden väärän jälkeen vaihto ja kirjautuminen → 429, istunto säilyy", async () => {
    const matti = await login(MATTI);
    for (let i = 0; i < 5; i++) {
      await call(matti, "put", "/api/me/password", passwordChange("vaara"));
    }
    t.clock.set(at("10:14"));

    const res = await call(matti, "put", "/api/me/password", passwordChange("Taksi-2026")); // spec 003 H20

    expect(res.status).toBe(429);
    expect(res.body).toMatchObject({
      code: "TOO_MANY_ATTEMPTS",
      details: { retryAfterSeconds: 60 },
    });
    expect((await tryLogin(MATTI)).status).toBe(429);
    expect((await refresh(matti.cookie)).status).toBe(200);
  });

  it("H21: oman sähköpostin vaihto ilman salasanaa tai väärällä salasanalla hylätään", async () => {
    const mikko = await login(MIKKO);
    const newEmail = "pomo@taksimikkeli.com";

    const missing = await call(mikko, "put", "/api/me/email", { newEmail }); // spec 003 H21
    expect(missing.status).toBe(400);
    expect(missing.body.code).toBe("INVALID_REQUEST");

    for (let i = 0; i < 5; i++) {
      const wrong = await call(mikko, "put", "/api/me/email", {
        newEmail,
        currentPassword: sha256("vaara"),
      });
      expect(wrong.status).toBe(422);
      expect(wrong.body.code).toBe("WRONG_CURRENT_PASSWORD");
    }
    expect((await tryLogin(MIKKO)).status).toBe(429); // laskuri kasvoi (J2)
    expect(await t.findUser(newEmail)).toBeNull();
  });

  it.each([
    ["MATTI@taksimikkeli.com", 409, "EMAIL_TAKEN"],
    ["mikko@", 422, "INVALID_EMAIL"],
  ])("H22: omaksi sähköpostiksi %s → %i %s", async (newEmail, status, code) => {
    const res = await call(await login(MIKKO), "put", "/api/me/email", {
      newEmail,
      currentPassword: sha256("Taksi-2026"),
    }); // spec 003 H22

    expect(res.status).toBe(status);
    expect(res.body.code).toBe(code);
  });

  it("H22: omaksi sähköpostiksi poistetun käyttäjän osoite → 409 EMAIL_TAKEN", async () => {
    await t.deleteUser(MATTI);

    const res = await call(await login(MIKKO), "put", "/api/me/email", {
      newEmail: MATTI,
      currentPassword: sha256("Taksi-2026"),
    }); // spec 003 H22

    expect(res.status).toBe(409);
    expect(res.body.code).toBe("EMAIL_TAKEN");
  });

  it("H23: työntekijä vaihtaa omaa sähköpostiaan → 403 FORBIDDEN", async () => {
    const res = await call(await login(MATTI), "put", "/api/me/email", {
      newEmail: "uusi@taksimikkeli.com",
      currentPassword: sha256("Taksi-2026"),
    }); // spec 003 H23

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("FORBIDDEN");
  });
});

describe("spec 003 – rinnakkaisuus", () => {
  it("samanaikaiset kirjautumiset ja salasanan vaihdot laskevat samaan rajaan", async () => {
    const matti = await login(MATTI);

    const responses = await Promise.all(
      Array.from({ length: 5 }, () => [
        tryLogin(MATTI, "vaara"),
        call(matti, "put", "/api/me/password", passwordChange("vaara")),
      ]).flat(),
    ); // J2, O11

    expect(responses.filter((r) => r.status === 429)).toHaveLength(5);
    expect(responses.filter((r) => [401, 422].includes(r.status))).toHaveLength(5);
  });

  it("samanaikainen muokkaus ei kumoa salasanan vaihtoa", async () => {
    const mikko = await login(MIKKO);
    const matti = await login(MATTI);
    const id = await idOf(MATTI);

    const responses = await Promise.all([
      call(matti, "put", "/api/me/password", passwordChange("Taksi-2026")),
      call(mikko, "put", `/api/users/${id}`, { name: "Matti Vuori", email: MATTI }),
    ]);

    expect(responses.map((r) => r.status)).toEqual([200, 200]);
    expect((await t.findUser(MATTI))?.name).toBe("Matti Vuori");
    expect((await tryLogin(MATTI, "Uusi-2027")).status).toBe(200);
  });

  it("samanaikainen salasanan vaihto ei palauta poistettua käyttäjää", async () => {
    const mikko = await login(MIKKO);
    const matti = await login(MATTI);
    const id = await idOf(MATTI);

    const [, deleted] = await Promise.all([
      call(matti, "put", "/api/me/password", passwordChange("Taksi-2026")),
      call(mikko, "delete", `/api/users/${id}`),
    ]);

    expect(deleted.status).toBe(204);
    expect((await t.findUser(MATTI))?.isDeleted).toBe(true); // K8, K10
  });
});

describe("spec 003 – vuorot ja blogi (vaativat speksit 005 ja 006)", () => {
  let api: ApiClient;
  let mattiId: string;

  /** Lisää Matille vuoron. Aiemmin alkanut vuoro lisätään siirtämällä kelloa hetkeksi. */
  async function addShift(startsAt: string, endsAt: string, createdAt = at("10:00")) {
    t.clock.set(createdAt);
    await api.ok(MIKKO, "post", "/api/shifts", { driverId: mattiId, vehicleId, startsAt, endsAt });
    t.clock.set(at("10:00"));
  }

  async function shiftStarts(): Promise<string[]> {
    const calendar = await api.ok(MIKKO, "get", "/api/calendar?from=2027-01-03&to=2027-01-06");
    return calendar.shifts.map((s: { startsAt: string }) => s.startsAt);
  }

  let vehicleId: string;

  beforeEach(async () => {
    api = new ApiClient(t);
    mattiId = await idOf(MATTI);
    const vehicle = await api.okForm(MIKKO, "post", "/api/vehicles", {
      name: "Mercedes-Benz E",
      registrationNumber: "ABC-123",
      taxiNumber: "12944",
      seats: 4,
    });
    vehicleId = vehicle.id;
  });

  it("A3: tuleva vuoro poistuu, ja mennyt säilyy työntekijän nimellä", async () => {
    await addShift(
      "2027-01-03T08:00:00+02:00",
      "2027-01-03T16:00:00+02:00",
      "2027-01-03T07:00:00+02:00",
    );
    await addShift("2027-01-05T08:00:00+02:00", "2027-01-05T16:00:00+02:00");

    await api.ok(MIKKO, "delete", `/api/users/${mattiId}`); // spec 003 A3, K8

    const calendar = await api.ok(MIKKO, "get", "/api/calendar?from=2027-01-03&to=2027-01-06");
    expect(calendar.shifts).toHaveLength(1);
    expect(calendar.shifts[0]).toMatchObject({
      startsAt: "2027-01-03T08:00:00+02:00",
      driver: { name: "Matti Virtanen" },
    });
  });

  it("A3: työntekijän blogipostaus säilyy", async () => {
    await api.okForm(MATTI, "post", "/api/blog-posts", {
      title: "Työpäivä",
      content: "Teksti",
      language: "fi",
      showAuthorName: true,
    });

    await api.ok(MIKKO, "delete", `/api/users/${mattiId}`); // spec 003 A3, B6

    const blog = await api.ok(null, "get", "/api/site/blog");
    expect(blog.items).toMatchObject([{ title: "Työpäivä", byline: "Matti Virtanen" }]);
  });

  it("A10: kesken oleva vuoro säilyy kalenterissa", async () => {
    await addShift(at("08:00"), at("16:00"), at("07:30"));
    t.clock.set(at("12:00"));

    await api.ok(MIKKO, "delete", `/api/users/${mattiId}`); // spec 003 A10, A28

    const calendar = await api.ok(MIKKO, "get", "/api/calendar?from=2027-01-04&to=2027-01-04");
    expect(calendar.shifts).toMatchObject([
      { startsAt: at("08:00"), endsAt: at("16:00"), driver: { name: "Matti Virtanen" } },
    ]);
  });

  it("H15: vuorojen poiston epäonnistuminen peruu koko poiston", async () => {
    const phone = await login(MATTI);
    await addShift("2027-01-05T08:00:00+02:00", "2027-01-05T16:00:00+02:00");
    const restore = await t.failDeletesFrom("shifts");

    const res = await api
      .call(MIKKO, "delete", `/api/users/${mattiId}`) // spec 003 H15, K8
      .finally(restore);

    expect(res.status).toBe(500);
    expect(res.body).toMatchObject({ code: "INTERNAL_ERROR" });
    expect(JSON.stringify(res.body)).not.toContain("testin virhe");
    expect((await t.findUser(MATTI))?.isDeleted).toBe(false);
    expect((await refresh(phone.cookie)).status).toBe(200);
    expect(await shiftStarts()).toEqual(["2027-01-05T08:00:00+02:00"]);
  });
});
