import { beforeEach, describe, expect, it } from "vitest";
import { ResetSuperAdminPassword } from "../../src/application/users/ResetSuperAdminPassword.js";
import { AuthFixture } from "./fakes/authFixture.js";
import { sha256 } from "./fakes/sha256.js";

/** Use case ResetSuperAdminPassword: palvelimen komento vaihtaa unohtuneen salasanan (K11, J9, J10). */

const EMAIL = "mikko@taksimikkeli.com";
let f: AuthFixture;

function reset(email: string, password = sha256("Uusi-2027")) {
  return new ResetSuperAdminPassword({
    unitOfWork: f.uow,
    passwordHasher: f.passwordHasher,
    clock: f.clock,
    settings: f.settings,
  }).execute({ email, newPassword: password });
}

beforeEach(async () => {
  f = new AuthFixture("2027-01-04T10:00:00+02:00");
});

describe("ResetSuperAdminPassword", () => {
  it("vaihtaa salasanan, poistaa eston ja mitätöi tokenit", async () => {
    await f.seedUser({ email: EMAIL, role: "SuperAdmin" });
    const { refreshToken } = await f.login(EMAIL);
    for (let i = 0; i < 5; i++) await f.tryLogin(EMAIL, "vaara");

    const result = await reset("Mikko@taksimikkeli.com"); // spec 003 A8

    expect(result.ok).toBe(true);
    expect((await f.storedToken(refreshToken))?.isRevoked).toBe(true);
    expect((await f.tryLogin(EMAIL, "Uusi-2027")).ok).toBe(true);
  });

  it("hylkää työntekijän, tuntemattoman ja poistetun käyttäjän", async () => {
    await f.seedUser({ email: "matti@taksimikkeli.com" });
    await f.deleteUser(await f.seedUser({ email: "vanha@taksimikkeli.com", role: "SuperAdmin" }));

    for (const email of ["matti", "vanha", "tuntematon"]) {
      expect(await reset(`${email}@taksimikkeli.com`)).toMatchObject({
        error: { code: "USER_NOT_FOUND" },
      }); // K11: vain SuperAdmin
    }
    expect((await f.tryLogin("matti@taksimikkeli.com", "Taksi-2026")).ok).toBe(true);
  });

  it("hylkää virheellisen sähköpostin ja salasanan muodon", async () => {
    expect(await reset("mikko@")).toMatchObject({ error: { code: "INVALID_EMAIL" } });
    expect(await reset(EMAIL, "Uusi-2027")).toMatchObject({ error: { code: "INVALID_REQUEST" } });
  });
});
