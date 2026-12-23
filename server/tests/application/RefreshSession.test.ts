import { beforeEach, describe, expect, it } from "vitest";
import { RefreshSession } from "../../src/application/auth/RefreshSession.js";
import { AuthFixture } from "./fakes/authFixture.js";

/**
 * Use case RefreshSession: refresh-tokenin uusiminen ja rotaatio (speksi 002; J5, J6, J7, K10).
 * Token kelpaa kerran: uusiminen korvaa sen uudella. Korvatun tokenin uudelleenkäyttö
 * mitätöi käyttäjän kaikki tokenit (J7); muu mitätöity token vain hylätään (A27).
 */

/** Maanantai 4.1.2027 ja seuraava maanantai, Helsingin talviaika. */
const monday = (time: string): string => `2027-01-04T${time}:00+02:00`;
const nextMonday = (time: string): string => `2027-01-11T${time}:00+02:00`;

let f: AuthFixture;

function refresh(refreshToken: string | null) {
  return new RefreshSession({
    unitOfWork: f.uow,
    tokenService: f.tokenService,
    clock: f.clock,
    settings: f.settings,
  }).execute({ refreshToken });
}

beforeEach(async () => {
  f = new AuthFixture(monday("10:00"));
  await f.seedUser({ email: "matti@taksimikkeli.com" });
});

describe("RefreshSession – onnistuu", () => {
  it("antaa uuden access- ja refresh-tokenin ja merkitsee vanhan korvatuksi", async () => {
    const { refreshToken } = await f.login("matti@taksimikkeli.com");
    f.clock.set(monday("10:20"));

    const result = await refresh(refreshToken); // spec 002 A3

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.accessToken).not.toBe("");
    expect(result.value.refreshToken).not.toBe(refreshToken);
    expect(result.value.accessTokenExpiresAt).toEqual(new Date(monday("10:35")));
    expect((await f.storedToken(refreshToken))?.replacedAt).toEqual(new Date(monday("10:20")));
    expect((await f.storedToken(result.value.refreshToken))?.isUsable(f.clock.now())).toBe(true);
  });

  it("antaa uuden refresh-tokenin, joka on voimassa 7 päivää uusimisesta", async () => {
    const { refreshToken } = await f.login("matti@taksimikkeli.com");
    f.clock.set(monday("18:00"));

    const result = await refresh(refreshToken); // spec 002 O2

    expect(result.ok).toBe(true);
    if (result.ok)
      expect(result.value.refreshTokenExpiresAt).toEqual(new Date(nextMonday("18:00")));
  });

  it("uusii tokenin, joka on luotu maanantaina 10:00, vielä seuraavana maanantaina 09:59", async () => {
    const { refreshToken } = await f.login("matti@taksimikkeli.com");
    f.clock.set(nextMonday("09:59"));

    const result = await refresh(refreshToken); // spec 002 A5

    expect(result.ok).toBe(true);
  });

  it("palauttaa käyttäjän tiedot ja roolin tietokannasta", async () => {
    const mikko = await f.seedUser({ email: "mikko@taksimikkeli.com", name: "Mikko" });
    const { refreshToken } = await f.login("mikko@taksimikkeli.com");
    await f.changeRole(mikko, "SuperAdmin");

    const result = await refresh(refreshToken); // J4

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.user.role).toBe("SuperAdmin");
  });
});

describe("RefreshSession – hylkää", () => {
  it("hylkää puuttuvan tokenin", async () => {
    const result = await refresh(null); // spec 002 H5

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_REQUIRED");
  });

  it("hylkää tokenin seuraavana maanantaina kello 10:00", async () => {
    const { refreshToken } = await f.login("matti@taksimikkeli.com");
    f.clock.set(nextMonday("10:00"));

    const result = await refresh(refreshToken); // spec 002 H4

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_REQUIRED");
  });

  it("hylkää tokenin, jota ei ole järjestelmässä", async () => {
    const result = await refresh("refresh-tuntematon"); // spec 002 H5

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_REQUIRED");
  });

  it("hylkää jo uusimiseen käytetyn tokenin ja mitätöi käyttäjän kaikki tokenit", async () => {
    const phone = await f.login("matti@taksimikkeli.com");
    const computer = await f.login("matti@taksimikkeli.com");
    const first = await refresh(computer.refreshToken);
    expect(first.ok).toBe(true);

    const reuse = await refresh(computer.refreshToken); // spec 002 H6, J7

    expect(reuse.ok).toBe(false);
    if (!reuse.ok) expect(reuse.error.code).toBe("AUTH_REQUIRED");
    expect((await f.storedToken(phone.refreshToken))?.isRevoked).toBe(true);
    if (first.ok) expect((await f.storedToken(first.value.refreshToken))?.isRevoked).toBe(true);
  });

  it("hylkää uloskirjautumisessa mitätöidyn tokenin, mutta muut laitteet säilyvät", async () => {
    const phone = await f.login("matti@taksimikkeli.com");
    const computer = await f.login("matti@taksimikkeli.com");
    const stored = await f.storedToken(computer.refreshToken);
    stored?.revoke(f.clock.now());
    if (stored) await f.uow.refreshTokens.save(stored);

    const result = await refresh(computer.refreshToken); // spec 002 H7, A27

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_REQUIRED");
    expect((await f.storedToken(phone.refreshToken))?.isRevoked).toBe(false);
    expect((await refresh(phone.refreshToken)).ok).toBe(true);
  });

  it("hylkää poistetun käyttäjän tokenin", async () => {
    const liisa = await f.seedUser({ email: "liisa@taksimikkeli.com", name: "Liisa" });
    const { refreshToken } = await f.login("liisa@taksimikkeli.com");
    await f.deleteUser(liisa);

    const result = await refresh(refreshToken); // spec 002 H9, K10

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_REQUIRED");
  });

  it("hylkää salasanan vaihtoa edeltävän tokenin, mutta vaihdon jälkeinen istunto säilyy", async () => {
    const before = await f.login("matti@taksimikkeli.com");
    const matti = (await f.uow.users.all()).find((u) => u.email.value === "matti@taksimikkeli.com");
    await f.uow.refreshTokens.revokeAllForUser(matti?.id ?? "", f.clock.now()); // J9 (toiminto 003)
    const after = await f.login("matti@taksimikkeli.com");

    const old = await refresh(before.refreshToken); // spec 002 H10

    expect(old.ok).toBe(false);
    if (!old.ok) expect(old.error.code).toBe("AUTH_REQUIRED");
    expect((await refresh(after.refreshToken)).ok).toBe(true);
  });

  it("käsittelee häviävän rinnakkaisen uusimisen uudelleenkäyttönä", async () => {
    const { refreshToken } = await f.login("matti@taksimikkeli.com");
    const stored = await f.storedToken(refreshToken);
    // Toinen pyyntö ehti korvata tokenin sillä välin, kun tämä luki sen (spec 002 H11).
    const original = f.uow.refreshTokens.findByHash.bind(f.uow.refreshTokens);
    f.uow.refreshTokens.findByHash = async (hash) => {
      const token = await original(hash);
      if (stored) {
        const racer = await original(hash);
        racer?.markReplaced(f.clock.now());
        if (racer) await f.uow.refreshTokens.replace(racer);
      }
      return token;
    };

    const result = await refresh(refreshToken); // spec 002 H11, J6, J7

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_REQUIRED");
    expect((await original(f.tokenService.hashRefreshToken(refreshToken)))?.isRevoked).toBe(true);
  });
});
