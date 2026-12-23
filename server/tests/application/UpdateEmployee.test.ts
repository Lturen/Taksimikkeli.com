import { beforeEach, describe, expect, it } from "vitest";
import { UpdateEmployee } from "../../src/application/users/UpdateEmployee.js";
import type { User } from "../../src/domain/users/User.js";
import { AuthFixture } from "./fakes/authFixture.js";

/** Use case UpdateEmployee: SuperAdmin muokkaa työntekijän nimeä ja sähköpostia (K1, K2, K12). */

let f: AuthFixture;
let mikko: User;
let matti: User;

function update(userId: string, input: { name?: string; email?: string }, actor: User = mikko) {
  return new UpdateEmployee({ unitOfWork: f.uow, settings: f.settings }).execute({
    currentUser: f.actor(actor),
    userId,
    name: input.name ?? "Matti Virtanen",
    email: input.email ?? "matti@taksimikkeli.com",
  });
}

beforeEach(async () => {
  f = new AuthFixture("2027-01-04T10:00:00+02:00");
  mikko = await f.seedUser({ email: "mikko@taksimikkeli.com", role: "SuperAdmin", name: "Mikko" });
  matti = await f.seedUser({ email: "matti@taksimikkeli.com" });
});

describe("UpdateEmployee", () => {
  it("muuttaa tiedot, ja istunnot säilyvät", async () => {
    const { refreshToken } = await f.login("matti@taksimikkeli.com");

    const result = await update(matti.id, {
      name: "Matti Vuori",
      email: "Matti.V@taksimikkeli.com",
    }); // spec 003 A11, O10

    expect(result).toMatchObject({
      ok: true,
      value: { name: "Matti Vuori", email: "matti.v@taksimikkeli.com" },
    });
    expect((await f.storedToken(refreshToken))?.isRevoked).toBe(false);
    expect((await f.tryLogin("matti@taksimikkeli.com", "Taksi-2026")).ok).toBe(false);
    expect((await f.tryLogin("matti.v@taksimikkeli.com", "Taksi-2026")).ok).toBe(true);
  });

  it("sallii pelkän nimen muuttamisen samalla sähköpostilla", async () => {
    expect((await update(matti.id, { name: "Matti Vuori" })).ok).toBe(true); // spec 003 A11
  });

  it("hylkää työntekijän kutsun, myös omista tiedoista", async () => {
    const result = await update(matti.id, { name: "Pomo" }, matti); // spec 003 H1, H23

    expect(result).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
  });

  it("hylkää tuntemattoman ja poistetun käyttäjän", async () => {
    await f.deleteUser(matti);

    expect(await update(matti.id, {})).toMatchObject({ error: { code: "USER_NOT_FOUND" } }); // spec 003 H13
    expect(await update("tuntematon", {})).toMatchObject({ error: { code: "USER_NOT_FOUND" } });
  });

  it("hylkää omat ja toisen SuperAdminin tiedot", async () => {
    const other = await f.seedUser({ email: "toinen@taksimikkeli.com", role: "SuperAdmin" });

    for (const id of [mikko.id, other.id]) {
      const result = await update(id, { name: "Uusi", email: "uusi@taksimikkeli.com" }); // spec 003 H17
      expect(result).toMatchObject({ ok: false, error: { code: "SUPERADMIN_PROTECTED" } });
    }
  });

  it.each([false, true])("hylkää toisen sähköpostin (poistettu: %s)", async (deleted) => {
    const liisa = await f.seedUser({ email: "liisa@taksimikkeli.com" });
    if (deleted) await f.deleteUser(liisa);

    const result = await update(matti.id, { email: "Liisa@taksimikkeli.com" }); // spec 003 H18

    expect(result).toMatchObject({ ok: false, error: { code: "EMAIL_TAKEN" } });
  });

  it.each([
    [{ email: "matti@" }, "INVALID_EMAIL"],
    [{ name: "   " }, "FIELD_INVALID"],
  ])("hylkää syötteen %j koodilla %s", async (input, code) => {
    expect(await update(matti.id, input)).toMatchObject({ ok: false, error: { code } }); // spec 003 H19
  });
});
