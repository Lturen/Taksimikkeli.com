import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sha256 } from "../application/fakes/sha256.js";
import { createTestApp, TEST_JWT_SECRET, type TestApp } from "./testApp.js";

/**
 * Speksi 002 – Tokenit ja uloskirjautuminen, HTTP:n yli oikeaa testikantaa vasten (A83).
 * Reitit: rajapinta.md, POST /api/auth/refresh, POST /api/auth/logout ja GET /api/me.
 * Suojattuna pyyntönä käytetään GET /api/me, koska kalenteri (005) ei ole vielä olemassa.
 *
 * Muualla testatut kriteerit:
 * - A4 ja A10 (uusiminen näkymättömästi, yksi uusiminen välilehtien välillä): frontend (web/tests).
 * - A8 SuperAdminin toiminnolla: spec003-kayttajien-hallinta.test.ts. Tässä rooli luetaan /api/me:ssä tietokannasta.
 */

/** Maanantai 4.1.2027 ja seuraava maanantai, Helsingin talviaika. */
const monday = (time: string): string => `2027-01-04T${time}:00+02:00`;
const nextMonday = (time: string): string => `2027-01-11T${time}:00+02:00`;

let t: TestApp;

interface Session {
  accessToken: string;
  /** Evästeen arvo muodossa `refreshToken=...`, valmiina Cookie-otsikkoon. */
  cookie: string;
}

function setCookies(res: request.Response): string[] {
  const raw = res.headers["set-cookie"];
  return Array.isArray(raw) ? raw : raw ? [raw] : [];
}

function refreshCookieLine(res: request.Response): string | undefined {
  return setCookies(res).find((c) => c.startsWith("refreshToken="));
}

function cookieValue(res: request.Response): string {
  const line = refreshCookieLine(res);
  if (!line) throw new Error("Vastauksessa ei ole refresh-evästettä");
  return line.split(";")[0] ?? "";
}

/** Eväste poistetaan asettamalla se tyhjäksi ja vanhentuneeksi. */
function cookieCleared(res: request.Response): boolean {
  const line = refreshCookieLine(res);
  return (
    line !== undefined &&
    line.startsWith("refreshToken=;") &&
    /Expires=Thu, 01 Jan 1970/i.test(line)
  );
}

async function login(email = "matti@taksimikkeli.com"): Promise<Session> {
  const res = await request(t.app)
    .post("/api/auth/login")
    .send({ email, password: sha256("Taksi-2026") });
  expect(res.status).toBe(200);
  return { accessToken: res.body.accessToken, cookie: cookieValue(res) };
}

function refresh(cookie?: string) {
  const req = request(t.app).post("/api/auth/refresh");
  return cookie ? req.set("Cookie", cookie) : req;
}

function logout(cookie?: string) {
  const req = request(t.app).post("/api/auth/logout");
  return cookie ? req.set("Cookie", cookie) : req;
}

function me(accessToken?: string) {
  const req = request(t.app).get("/api/me");
  return accessToken ? req.set("Authorization", `Bearer ${accessToken}`) : req;
}

beforeAll(() => {
  t = createTestApp({ now: monday("10:00") });
});

beforeEach(async () => {
  await t.resetDatabase();
  t.clock.set(monday("10:00"));
  t.logger.lines.length = 0;
  await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
});

afterAll(async () => {
  await t.close();
});

describe("spec 002 – onnistuneet tilanteet", () => {
  it("A1: kello 10:00 kirjautunut tekee suojatun pyynnön kello 10:14", async () => {
    const { accessToken } = await login();
    t.clock.set(monday("10:14"));

    const res = await me(accessToken); // spec 002 A1

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: "Matti Virtanen",
      email: "matti@taksimikkeli.com",
      role: "Admin",
    });
  });

  it("A2: access-tokenissa on käyttäjästä vain Id ja rooli", async () => {
    const { accessToken } = await login();

    const payload = jwt.decode(accessToken); // spec 002 A2

    expect(payload).not.toBeNull();
    expect(Object.keys(payload as object).sort()).toEqual(["exp", "iat", "role", "sub"]);
    expect(accessToken).not.toContain("matti");
    expect(JSON.stringify(payload)).not.toContain("Matti");
  });

  it("A3: uusiminen antaa uuden access-tokenin ja uuden refresh-evästeen", async () => {
    const session = await login();
    t.clock.set(monday("10:20"));

    const res = await refresh(session.cookie); // spec 002 A3

    expect(res.status).toBe(200);
    expect(res.body.accessToken).not.toBe(session.accessToken);
    expect(res.body.accessTokenExpiresAt).toBe("2027-01-04T10:35:00+02:00");
    expect(res.body.user.email).toBe("matti@taksimikkeli.com");
    expect(res.body).not.toHaveProperty("refreshToken"); // A84
    expect(cookieValue(res)).not.toBe(session.cookie);
    expect(refreshCookieLine(res)).toMatch(/HttpOnly/i);
    expect(refreshCookieLine(res)).toMatch(/Path=\/api\/auth/i);
  });

  it.todo("A4: uusiminen ei näy käyttäjälle – web/tests/auth/session.test.tsx");

  it("A5: maanantaina 10:00 luotu token uusitaan seuraavana maanantaina 09:59", async () => {
    const session = await login();
    t.clock.set(nextMonday("09:59"));

    const res = await refresh(session.cookie); // spec 002 A5

    expect(res.status).toBe(200);
  });

  it("A6: tietokannassa on vain refresh-tokenin tiiviste", async () => {
    const session = await login();
    const raw = session.cookie.replace("refreshToken=", "");

    const rows = await t.refreshTokenRows(); // spec 002 A6, J5

    expect(rows).toHaveLength(1);
    expect(rows[0]?.["token_hash"]).toBe(sha256(raw));
    expect(JSON.stringify(rows)).not.toContain(raw);
  });

  it("A7: uloskirjautuminen tietokoneella ei kirjaa puhelinta ulos", async () => {
    const phone = await login();
    const computer = await login();

    const res = await logout(computer.cookie); // spec 002 A7

    expect(res.status).toBe(204);
    expect(cookieCleared(res)).toBe(true);
    expect((await refresh(computer.cookie)).status).toBe(401);
    expect((await refresh(phone.cookie)).status).toBe(200);
  });

  it("A8: rooli luetaan tietokannasta, vaikka tokenissa on toinen", async () => {
    await t.seedUser({
      email: "mikko@taksimikkeli.com",
      password: "Taksi-2026",
      role: "SuperAdmin",
      name: "Mikko",
    });
    const { accessToken } = await login("mikko@taksimikkeli.com");
    await t.changeRole("mikko@taksimikkeli.com", "Admin");

    const res = await me(accessToken); // spec 002 A8, J4

    expect(jwt.decode(accessToken)).toMatchObject({ role: "SuperAdmin" });
    expect(res.status).toBe(200);
    expect(res.body.role).toBe("Admin");
  });

  it("A9: uloskirjautuminen vanhentuneella tokenilla onnistuu ilman virhettä", async () => {
    const session = await login();
    t.clock.set(nextMonday("12:00"));

    const res = await logout(session.cookie); // spec 002 A9, O6

    expect(res.status).toBe(204);
    expect(cookieCleared(res)).toBe(true);
  });

  it("A9: uloskirjautuminen ilman evästettä onnistuu", async () => {
    const res = await logout(); // spec 002 O6

    expect(res.status).toBe(204);
  });

  it.todo(
    "A10: kaksi välilehteä uusii tokenin vain kerran – Web Locks, web/tests/auth/session.test.tsx",
  );
});

describe("spec 002 – hylkäykset", () => {
  it("H1: suojattu pyyntö ilman access-tokenia → 401 AUTH_REQUIRED", async () => {
    const res = await me(); // spec 002 H1

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
  });

  it("H2: muutettu access-token → 401 AUTH_REQUIRED", async () => {
    const { accessToken } = await login();
    const [header, , signature] = accessToken.split(".");
    const forgedPayload = Buffer.from(
      JSON.stringify({ ...(jwt.decode(accessToken) as object), role: "SuperAdmin" }),
    ).toString("base64url");

    const res = await me(`${header}.${forgedPayload}.${signature}`); // spec 002 H2

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
  });

  it("H2: väärällä avaimella allekirjoitettu access-token → 401 AUTH_REQUIRED", async () => {
    const { accessToken } = await login();
    const payload = jwt.decode(accessToken) as jwt.JwtPayload;
    const forged = jwt.sign(payload, `${TEST_JWT_SECRET}-vaara`, { algorithm: "HS256" });

    const res = await me(forged); // spec 002 H2

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
  });

  it("H2: allekirjoittamaton access-token (alg none) → 401 AUTH_REQUIRED", async () => {
    const { accessToken } = await login();
    const payload = jwt.decode(accessToken) as jwt.JwtPayload;
    const unsigned = jwt.sign(payload, "", { algorithm: "none" });

    const res = await me(unsigned); // spec 002 H2, J3

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
  });

  it("H3: kello 10:00 saatu access-token kello 10:15 → 401 TOKEN_EXPIRED", async () => {
    const { accessToken } = await login();
    t.clock.set(monday("10:15"));

    const res = await me(accessToken); // spec 002 H3

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("TOKEN_EXPIRED");
  });

  it("H4: maanantaina 10:00 luotu refresh-token seuraavana maanantaina 10:00 → 401", async () => {
    const session = await login();
    t.clock.set(nextMonday("10:00"));

    const res = await refresh(session.cookie); // spec 002 H4

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
    expect(cookieCleared(res)).toBe(true);
  });

  it("H5: tuntematon refresh-token → 401 AUTH_REQUIRED", async () => {
    const res = await refresh("refreshToken=tuntematon"); // spec 002 H5

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
    expect(cookieCleared(res)).toBe(true);
  });

  it("H5: uusiminen ilman evästettä → 401 AUTH_REQUIRED", async () => {
    const res = await refresh(); // spec 002 H5

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
  });

  it("H6: jo käytetty refresh-token → 401, ja kaikki laitteet kirjataan ulos", async () => {
    const phone = await login();
    const computer = await login();
    const renewed = await refresh(computer.cookie);
    expect(renewed.status).toBe(200);

    const reuse = await refresh(computer.cookie); // spec 002 H6, J7

    expect(reuse.status).toBe(401);
    expect(reuse.body.code).toBe("AUTH_REQUIRED");
    expect((await refresh(phone.cookie)).status).toBe(401);
    expect((await refresh(cookieValue(renewed))).status).toBe(401);
  });

  it("H7: uloskirjautumisen jälkeen tokenilla ei voi uusia, muut laitteet säilyvät", async () => {
    const phone = await login();
    const computer = await login();
    await logout(computer.cookie);

    const res = await refresh(computer.cookie); // spec 002 H7, A27

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
    expect((await refresh(phone.cookie)).status).toBe(200);
  });

  it("H8: poistetun käyttäjän voimassa oleva access-token → 401 AUTH_REQUIRED", async () => {
    const { accessToken } = await login();
    await t.deleteUser("matti@taksimikkeli.com");

    const res = await me(accessToken); // spec 002 H8, K10

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
  });

  it("H9: poistetun käyttäjän refresh-token → 401 AUTH_REQUIRED", async () => {
    const session = await login();
    await t.deleteUser("matti@taksimikkeli.com");

    const res = await refresh(session.cookie); // spec 002 H9, K10

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
  });

  it("H10: salasanan vaihtoa edeltävä refresh-token hylätään, uusi istunto säilyy", async () => {
    const before = await login();
    await t.revokeAllRefreshTokens("matti@taksimikkeli.com"); // J9 (toiminto 003)
    const after = await login();

    const res = await refresh(before.cookie); // spec 002 H10

    expect(res.status).toBe(401);
    expect(res.body.code).toBe("AUTH_REQUIRED");
    expect((await refresh(after.cookie)).status).toBe(200);
  });

  it("H11: sama refresh-token kahdessa samanaikaisessa pyynnössä → vain toinen onnistuu", async () => {
    const session = await login();

    const responses = await Promise.all([refresh(session.cookie), refresh(session.cookie)]); // spec 002 H11

    expect(responses.map((r) => r.status).sort()).toEqual([200, 401]);
  });
});

describe("spec 002 – tietosuoja", () => {
  it("uusimisen vastaus ei sisällä refresh-tokenia eikä sen tiivistettä", async () => {
    const session = await login();
    const raw = session.cookie.replace("refreshToken=", "");

    const res = await refresh(session.cookie); // A84, arkkitehtuuri.md tietosuojatesti

    const body = JSON.stringify(res.body);
    expect(body).not.toContain(raw);
    expect(body).not.toContain(sha256(raw));
    expect(body).not.toMatch(/passwordHash|tokenHash/i);
    expect(t.logger.text()).not.toContain(raw);
  });
});
