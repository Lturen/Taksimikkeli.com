import { beforeEach, describe, expect, it } from "vitest";
import { GetCurrentUser } from "../../src/application/auth/GetCurrentUser.js";
import { AuthFixture } from "./fakes/authFixture.js";

/**
 * Use case GetCurrentUser: suojatun pyynnön kutsuja access-tokenista (J3) ja
 * käyttäjä ja rooli tietokannasta jokaisella pyynnöllä (J4, K10, kielto 8).
 */

const at = (time: string): string => `2027-01-04T${time}:00+02:00`;

let f: AuthFixture;

function currentUser(accessToken: string | null) {
  return new GetCurrentUser({
    unitOfWork: f.uow,
    tokenService: f.tokenService,
    clock: f.clock,
  }).execute({ accessToken });
}

beforeEach(() => {
  f = new AuthFixture(at("10:00"));
});

describe("GetCurrentUser – onnistuu", () => {
  it("hyväksyy kello 10:00 saadun tokenin kello 10:14", async () => {
    const matti = await f.seedUser({ email: "matti@taksimikkeli.com" });
    const { accessToken } = await f.login("matti@taksimikkeli.com");
    f.clock.set(at("10:14"));

    const result = await currentUser(accessToken); // spec 002 A1

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toEqual({
        id: matti.id,
        name: "Matti Virtanen",
        email: "matti@taksimikkeli.com",
        role: "Admin",
      });
    }
  });

  it("lukee roolin tietokannasta eikä tokenista", async () => {
    const mikko = await f.seedUser({ email: "mikko@taksimikkeli.com", role: "SuperAdmin" });
    const { accessToken } = await f.login("mikko@taksimikkeli.com"); // tokenissa SuperAdmin
    await f.changeRole(mikko, "Admin");

    const result = await currentUser(accessToken); // spec 002 A8, J4

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.role).toBe("Admin");
  });
});

describe("GetCurrentUser – hylkää", () => {
  it("hylkää pyynnön ilman tokenia", async () => {
    const result = await currentUser(null); // spec 002 H1

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_REQUIRED");
  });

  it("hylkää muutetun tokenin", async () => {
    const result = await currentUser("muutettu-token"); // spec 002 H2

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_REQUIRED");
  });

  it("hylkää kello 10:00 saadun tokenin kello 10:15 vanhentuneena", async () => {
    await f.seedUser({ email: "matti@taksimikkeli.com" });
    const { accessToken } = await f.login("matti@taksimikkeli.com");
    f.clock.set(at("10:15"));

    const result = await currentUser(accessToken); // spec 002 H3

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("TOKEN_EXPIRED");
  });

  it("hylkää poistetun käyttäjän voimassa olevan tokenin heti", async () => {
    const matti = await f.seedUser({ email: "matti@taksimikkeli.com" });
    const { accessToken } = await f.login("matti@taksimikkeli.com");
    await f.deleteUser(matti);

    const result = await currentUser(accessToken); // spec 002 H8, K10

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_REQUIRED");
  });

  it("hylkää tokenin, jonka käyttäjää ei ole", async () => {
    const result = await currentUser(
      `access|00000000-0000-4000-8000-999999999999|Admin|${new Date(at("10:15")).toISOString()}`,
    ); // J4

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("AUTH_REQUIRED");
  });
});
