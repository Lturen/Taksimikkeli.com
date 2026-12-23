import { beforeEach, describe, expect, it } from "vitest";
import { ListUsers } from "../../src/application/users/ListUsers.js";
import { AuthFixture } from "./fakes/authFixture.js";

/** Use case ListUsers: käyttäjälista vain SuperAdminille, ilman poistettuja (003 O4). */

let f: AuthFixture;

beforeEach(() => {
  f = new AuthFixture("2027-01-04T10:00:00+02:00");
});

describe("ListUsers", () => {
  it("palauttaa käyttäjät suomen aakkosissa ilman poistettuja ja tiivisteitä", async () => {
    const mikko = await f.seedUser({ email: "m@t.fi", role: "SuperAdmin", name: "Mikko" });
    await f.seedUser({ email: "a@t.fi", name: "Äijö" });
    await f.seedUser({ email: "z@t.fi", name: "Zoe" });
    await f.seedUser({ email: "l@t.fi", role: "SuperAdmin", name: "liisa" });
    await f.deleteUser(await f.seedUser({ email: "p@t.fi", name: "Poistettu" }));

    const result = await new ListUsers({ unitOfWork: f.uow }).execute({
      currentUser: f.actor(mikko),
    }); // spec 003 A2

    if (!result.ok) throw new Error(result.error.code);
    expect(result.value.map((u) => u.name)).toEqual(["liisa", "Mikko", "Zoe", "Äijö"]);
    expect(result.value.map((u) => u.canDelete)).toEqual([false, false, true, true]);
    expect(result.value.map((u) => u.canEdit)).toEqual([false, false, true, true]);
    expect(JSON.stringify(result.value)).not.toContain("bcrypt");
  });

  it("hylkää työntekijän kutsun", async () => {
    const matti = await f.seedUser({ email: "matti@taksimikkeli.com" });

    const result = await new ListUsers({ unitOfWork: f.uow }).execute({
      currentUser: f.actor(matti),
    }); // spec 003 H1

    expect(result).toMatchObject({ ok: false, error: { code: "FORBIDDEN" } });
  });
});
