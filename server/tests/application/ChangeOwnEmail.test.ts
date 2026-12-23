import { beforeEach, describe, expect, it } from "vitest";
import { ChangeOwnEmail } from "../../src/application/users/ChangeOwnEmail.js";
import type { User } from "../../src/domain/users/User.js";
import { AuthFixture } from "./fakes/authFixture.js";
import { sha256 } from "./fakes/sha256.js";

/** Use case ChangeOwnEmail: SuperAdmin vaihtaa oman sähköpostinsa (K1, K2, K13, J2). */

const EMAIL = "mikko@taksimikkeli.com";
let f: AuthFixture;
let mikko: User;

function change(newEmail: string, password = "Taksi-2026", actor: User = mikko) {
  return new ChangeOwnEmail({
    unitOfWork: f.uow,
    passwordHasher: f.passwordHasher,
    clock: f.clock,
    settings: f.settings,
  }).execute({ currentUser: f.actor(actor), currentPassword: sha256(password), newEmail });
}

beforeEach(async () => {
  f = new AuthFixture("2027-01-04T10:00:00+02:00");
  mikko = await f.seedUser({ email: EMAIL, role: "SuperAdmin", name: "Mikko" });
});

describe("ChangeOwnEmail", () => {
  it("vaihtaa sähköpostin, ja istunnot säilyvät", async () => {
    const { refreshToken } = await f.login(EMAIL);

    const result = await change("Uusi@taksimikkeli.com"); // spec 003 A13

    expect(result).toMatchObject({ ok: true, value: { email: "uusi@taksimikkeli.com" } });
    expect((await f.storedToken(refreshToken))?.isRevoked).toBe(false);
    expect((await f.tryLogin(EMAIL, "Taksi-2026")).ok).toBe(false);
    expect((await f.tryLogin("uusi@taksimikkeli.com", "Taksi-2026")).ok).toBe(true);
  });

  it("hylkää väärän salasanan ja kasvattaa laskuria", async () => {
    for (let i = 0; i < 5; i++) {
      expect(await change("uusi@taksimikkeli.com", "vaara")).toMatchObject({
        error: { code: "WRONG_CURRENT_PASSWORD" },
      }); // spec 003 H21
    }

    expect(await change("uusi@taksimikkeli.com")).toMatchObject({
      error: { code: "TOO_MANY_ATTEMPTS" },
    }); // J2
    expect((await f.uow.users.findById(mikko.id))?.email.value).toBe(EMAIL);
  });

  it.each([false, true])("hylkää käytössä olevan sähköpostin (poistettu: %s)", async (deleted) => {
    const liisa = await f.seedUser({ email: "liisa@taksimikkeli.com" });
    if (deleted) await f.deleteUser(liisa);

    expect(await change("Liisa@taksimikkeli.com")).toMatchObject({
      error: { code: "EMAIL_TAKEN" },
    }); // spec 003 H22
  });

  it("ei nollaa laskuria, kun vaihto hylätään käytössä olevan sähköpostin takia", async () => {
    await f.seedUser({ email: "liisa@taksimikkeli.com" });
    for (let i = 0; i < 4; i++) await change("uusi@taksimikkeli.com", "vaara");

    await change("liisa@taksimikkeli.com"); // hylkäys ei muuta tietoja (spec 003, Hylkäykset)
    await change("uusi@taksimikkeli.com", "vaara");

    expect(await change("uusi@taksimikkeli.com")).toMatchObject({
      error: { code: "TOO_MANY_ATTEMPTS" },
    });
  });

  it("hylkää virheellisen muodon", async () => {
    expect(await change("mikko@")).toMatchObject({ error: { code: "INVALID_EMAIL" } }); // spec 003 H22
  });

  it("hylkää työntekijän kutsun", async () => {
    const matti = await f.seedUser({ email: "matti@taksimikkeli.com" });

    expect(await change("uusi@taksimikkeli.com", "Taksi-2026", matti)).toMatchObject({
      error: { code: "FORBIDDEN" },
    }); // spec 003 H23
  });
});
