import { beforeEach, describe, expect, it } from "vitest";
import { ChangeOwnPassword } from "../../src/application/users/ChangeOwnPassword.js";
import type { User } from "../../src/domain/users/User.js";
import { AuthFixture } from "./fakes/authFixture.js";
import { sha256 } from "./fakes/sha256.js";

/** Use case ChangeOwnPassword: oman salasanan vaihto nykyisellä salasanalla (K6, J2, J9, 003 O5, O11). */

const EMAIL = "matti@taksimikkeli.com";
let f: AuthFixture;
let matti: User;

function change(current: string, next = "Uusi-2027") {
  return new ChangeOwnPassword({
    unitOfWork: f.uow,
    passwordHasher: f.passwordHasher,
    tokenService: f.tokenService,
    clock: f.clock,
    settings: f.settings,
  }).execute({
    currentUser: f.actor(matti),
    currentPassword: sha256(current),
    newPassword: sha256(next),
  });
}

beforeEach(async () => {
  f = new AuthFixture("2027-01-04T10:00:00+02:00");
  matti = await f.seedUser({ email: EMAIL });
});

describe("ChangeOwnPassword", () => {
  it("vaihtaa salasanan, mitätöi vanhat tokenit ja antaa tälle laitteelle uudet", async () => {
    const phone = await f.login(EMAIL);
    const computer = await f.login(EMAIL);

    const result = await change("Taksi-2026"); // spec 003 A5

    if (!result.ok) throw new Error(result.error.code);
    expect((await f.storedToken(phone.refreshToken))?.isRevoked).toBe(true);
    expect((await f.storedToken(computer.refreshToken))?.isRevoked).toBe(true);
    expect((await f.storedToken(result.value.refreshToken))?.isRevoked).toBe(false);
    expect((await f.tryLogin(EMAIL, "Taksi-2026")).ok).toBe(false);
    expect((await f.tryLogin(EMAIL, "Uusi-2027")).ok).toBe(true);
  });

  it("nollaa laskurin, kun nykyinen salasana on oikein", async () => {
    for (let i = 0; i < 4; i++) await change("vaara");

    expect((await change("Taksi-2026")).ok).toBe(true); // spec 003 A12

    for (let i = 0; i < 4; i++) {
      expect(await change("vaara")).toMatchObject({ error: { code: "WRONG_CURRENT_PASSWORD" } });
    }
    expect((await change("Uusi-2027")).ok).toBe(true);
  });

  it("hylkää väärän nykyisen salasanan, ja istunnot säilyvät", async () => {
    const phone = await f.login(EMAIL);

    const result = await change("vaara"); // spec 003 H12

    expect(result).toMatchObject({ ok: false, error: { code: "WRONG_CURRENT_PASSWORD" } });
    expect((await f.storedToken(phone.refreshToken))?.isRevoked).toBe(false);
    expect((await f.uow.users.findById(matti.id))?.passwordHash).toBe(matti.passwordHash);
  });

  it("estää vaihdon ja kirjautumisen viiden väärän jälkeen, istunnot säilyvät", async () => {
    const phone = await f.login(EMAIL);
    for (let i = 0; i < 5; i++) await change("vaara");
    f.clock.advanceMinutes(14);

    expect(await change("Taksi-2026")).toMatchObject({
      error: { code: "TOO_MANY_ATTEMPTS", details: { retryAfterSeconds: 60 } },
    }); // spec 003 H20
    expect(await f.tryLogin(EMAIL, "Taksi-2026")).toMatchObject({
      error: { code: "TOO_MANY_ATTEMPTS" },
    });
    expect((await f.storedToken(phone.refreshToken))?.isRevoked).toBe(false);

    f.clock.advanceMinutes(1);
    expect((await change("Taksi-2026")).ok).toBe(true);
  });

  it("laskee epäonnistuneet kirjautumiset samaan rajaan", async () => {
    for (let i = 0; i < 4; i++) await f.tryLogin(EMAIL, "vaara");
    await change("vaara"); // J2, O11

    expect(await change("Taksi-2026")).toMatchObject({ error: { code: "TOO_MANY_ATTEMPTS" } });
  });

  it("hylkää kutsujan, joka on poistettu tunnistamisen jälkeen", async () => {
    await f.deleteUser(matti);

    expect(await change("Taksi-2026")).toMatchObject({ error: { code: "AUTH_REQUIRED" } }); // K10
  });
});
