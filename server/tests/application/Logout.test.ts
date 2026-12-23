import { beforeEach, describe, expect, it } from "vitest";
import { Logout } from "../../src/application/auth/Logout.js";
import { AuthFixture } from "./fakes/authFixture.js";

/**
 * Use case Logout: uloskirjautuminen mitätöi vain käytössä olevan refresh-tokenin (J8, spec 002 O4)
 * ja onnistuu aina käyttäjän kannalta (O6).
 */

let f: AuthFixture;

function logout(refreshToken: string | null) {
  return new Logout({ unitOfWork: f.uow, tokenService: f.tokenService, clock: f.clock }).execute({
    refreshToken,
  });
}

beforeEach(async () => {
  f = new AuthFixture("2027-01-04T10:00:00+02:00");
  await f.seedUser({ email: "matti@taksimikkeli.com" });
});

describe("Logout", () => {
  it("mitätöi tietokoneen tokenin, ja puhelin pysyy kirjautuneena", async () => {
    const phone = await f.login("matti@taksimikkeli.com");
    const computer = await f.login("matti@taksimikkeli.com");

    const result = await logout(computer.refreshToken); // spec 002 A7

    expect(result.ok).toBe(true);
    expect((await f.storedToken(computer.refreshToken))?.isRevoked).toBe(true);
    expect((await f.storedToken(phone.refreshToken))?.isRevoked).toBe(false);
  });

  it("onnistuu vanhentuneella tokenilla ja mitätöi sen", async () => {
    const { refreshToken } = await f.login("matti@taksimikkeli.com");
    f.clock.set("2027-01-20T10:00:00+02:00");

    const result = await logout(refreshToken); // spec 002 A9, O6

    expect(result.ok).toBe(true);
    expect((await f.storedToken(refreshToken))?.isRevoked).toBe(true);
  });

  it("onnistuu ilman tokenia", async () => {
    expect((await logout(null)).ok).toBe(true); // spec 002 O6
  });

  it("onnistuu tuntemattomalla tokenilla", async () => {
    expect((await logout("refresh-tuntematon")).ok).toBe(true); // spec 002 O6
  });

  it("onnistuu toistamiseen samalla tokenilla", async () => {
    const { refreshToken } = await f.login("matti@taksimikkeli.com");
    await logout(refreshToken);

    expect((await logout(refreshToken)).ok).toBe(true); // spec 002 O6
  });
});
