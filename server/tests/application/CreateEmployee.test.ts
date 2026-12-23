import { beforeEach, describe, expect, it } from "vitest";
import { CreateEmployee } from "../../src/application/users/CreateEmployee.js";
import type { User } from "../../src/domain/users/User.js";
import { AuthFixture } from "./fakes/authFixture.js";
import { sha256 } from "./fakes/sha256.js";
import { testSettings } from "./fakes/testSettings.js";

/** Use case CreateEmployee: SuperAdmin lisää työntekijän (K1, K2, K4, K5, K7, 003 O3). */

let f: AuthFixture;
let mikko: User;

function create(
  input: { name?: string; email?: string; password?: string } = {},
  actor: User = mikko,
  settings = f.settings,
) {
  return new CreateEmployee({
    unitOfWork: f.uow,
    passwordHasher: f.passwordHasher,
    clock: f.clock,
    settings,
  }).execute({
    currentUser: f.actor(actor),
    name: input.name ?? "Matti Virtanen",
    email: input.email ?? "Matti@taksimikkeli.com",
    password: input.password ?? sha256("Taksi-2026"),
  });
}

beforeEach(async () => {
  f = new AuthFixture("2027-01-04T10:00:00+02:00");
  mikko = await f.seedUser({ email: "mikko@taksimikkeli.com", role: "SuperAdmin", name: "Mikko" });
});

describe("CreateEmployee", () => {
  it("luo työntekijän roolilla Admin, ja hän voi kirjautua heti", async () => {
    const result = await create(); // spec 003 A1

    expect(result).toMatchObject({
      ok: true,
      value: {
        name: "Matti Virtanen",
        email: "matti@taksimikkeli.com",
        role: "Admin",
        canEdit: true,
        canDelete: true,
      },
    });
    expect((await f.tryLogin("matti@taksimikkeli.com", "Taksi-2026")).ok).toBe(true);
  });

  it("tallentaa vain bcrypt-tiivisteen", async () => {
    await create(); // K4

    expect(f.uow.users.all()[1]?.passwordHash).toBe(`fake-bcrypt:${sha256("Taksi-2026")}`);
  });

  it("hylkää työntekijän kutsun", async () => {
    const liisa = await f.seedUser({ email: "liisa@taksimikkeli.com" });

    const result = await create({}, liisa); // spec 003 H1

    expect(result).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
    expect(f.uow.users.all()).toHaveLength(2);
  });

  it("hylkää käytössä olevan sähköpostin kirjainkoosta välittämättä", async () => {
    await create();

    const result = await create({ email: "MATTI@taksimikkeli.com" }); // spec 003 H3

    expect(result).toMatchObject({ ok: false, error: { code: "EMAIL_TAKEN" } });
  });

  it("hylkää poistetun käyttäjän sähköpostin", async () => {
    await f.deleteUser(await f.seedUser({ email: "matti@taksimikkeli.com" }));

    const result = await create(); // spec 003 H4, O1

    expect(result).toMatchObject({ ok: false, error: { code: "EMAIL_TAKEN" } });
  });

  it.each([
    [{ email: "matti@" }, "INVALID_EMAIL"], // spec 003 H5
    [{ name: "   " }, "FIELD_INVALID"], // spec 003 H6
    [{ name: "a".repeat(101) }, "FIELD_INVALID"], // spec 003 H6
    [{ password: "Taksi-2026" }, "INVALID_REQUEST"], // spec 003 H8
  ])("hylkää syötteen %j koodilla %s", async (input, code) => {
    const result = await create(input);

    expect(result).toMatchObject({ ok: false, error: { code } });
    expect(f.uow.users.all()).toHaveLength(1);
  });

  it("lukee nimen enimmäispituuden asetuksista", async () => {
    const settings = testSettings({ userNameMaxLength: 5 });

    const result = await create({ name: "Mattii" }, mikko, settings); // kielto 7

    expect(result).toMatchObject({ ok: false, error: { code: "FIELD_INVALID" } });
  });
});
