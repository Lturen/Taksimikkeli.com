import { beforeEach, describe, expect, it } from "vitest";
import { SetEmployeePassword } from "../../src/application/users/SetEmployeePassword.js";
import type { User } from "../../src/domain/users/User.js";
import { AuthFixture } from "./fakes/authFixture.js";
import { sha256 } from "./fakes/sha256.js";

/** Use case SetEmployeePassword: uusi salasana työntekijälle (K5, J9, J10). */

let f: AuthFixture;
let mikko: User;
let matti: User;

function setPassword(userId: string, actor: User = mikko, newPassword = sha256("Uusi-2027")) {
  return new SetEmployeePassword({
    unitOfWork: f.uow,
    passwordHasher: f.passwordHasher,
    clock: f.clock,
  }).execute({ currentUser: f.actor(actor), userId, newPassword });
}

beforeEach(async () => {
  f = new AuthFixture("2027-01-04T10:00:00+02:00");
  mikko = await f.seedUser({ email: "mikko@taksimikkeli.com", role: "SuperAdmin", name: "Mikko" });
  matti = await f.seedUser({ email: "matti@taksimikkeli.com" });
});

describe("SetEmployeePassword", () => {
  it("vaihtaa salasanan ja mitätöi vanhat tokenit", async () => {
    const { refreshToken } = await f.login("matti@taksimikkeli.com");

    const result = await setPassword(matti.id); // spec 003 A6

    expect(result.ok).toBe(true);
    expect((await f.storedToken(refreshToken))?.isRevoked).toBe(true);
    expect((await f.tryLogin("matti@taksimikkeli.com", "Taksi-2026")).ok).toBe(false);
    expect((await f.tryLogin("matti@taksimikkeli.com", "Uusi-2027")).ok).toBe(true);
  });

  it("poistaa kirjautumisen eston", async () => {
    for (let i = 0; i < 5; i++) await f.tryLogin("matti@taksimikkeli.com", "vaara");
    expect(await f.tryLogin("matti@taksimikkeli.com", "Taksi-2026")).toMatchObject({
      error: { code: "TOO_MANY_ATTEMPTS" },
    });

    await setPassword(matti.id); // spec 003 A7, J10

    expect((await f.tryLogin("matti@taksimikkeli.com", "Uusi-2027")).ok).toBe(true);
  });

  it("hylkää työntekijän kutsun", async () => {
    const liisa = await f.seedUser({ email: "liisa@taksimikkeli.com" });

    expect(await setPassword(matti.id, liisa)).toMatchObject({ error: { code: "FORBIDDEN" } }); // spec 003 H1
  });

  it("hylkää oman salasanan asettamisen ilman nykyistä", async () => {
    expect(await setPassword(mikko.id)).toMatchObject({
      error: { code: "OWN_PASSWORD_REQUIRES_CURRENT" },
    }); // spec 003 H11
  });

  it("hylkää toisen SuperAdminin salasanan", async () => {
    const other = await f.seedUser({ email: "toinen@taksimikkeli.com", role: "SuperAdmin" });

    expect(await setPassword(other.id)).toMatchObject({ error: { code: "SUPERADMIN_PROTECTED" } }); // spec 003 H16
  });

  it("hylkää tuntemattoman ja poistetun käyttäjän", async () => {
    await f.deleteUser(matti);

    expect(await setPassword(matti.id)).toMatchObject({ error: { code: "USER_NOT_FOUND" } }); // spec 003 H13
    expect(await setPassword("tuntematon")).toMatchObject({ error: { code: "USER_NOT_FOUND" } });
  });

  it("hylkää salasanan, joka ei ole tiiviste", async () => {
    expect(await setPassword(matti.id, mikko, "Uusi-2027")).toMatchObject({
      error: { code: "INVALID_REQUEST" },
    }); // spec 003 H8
  });
});
