import { beforeEach, describe, expect, it } from "vitest";
import { DeleteEmployee } from "../../src/application/users/DeleteEmployee.js";
import type { User } from "../../src/domain/users/User.js";
import { AuthFixture } from "./fakes/authFixture.js";

/** Use case DeleteEmployee: pehmeä poisto ja tokenien mitätöinti (K5, K8, K9). */

let f: AuthFixture;
let mikko: User;
let matti: User;

function remove(userId: string, actor: User = mikko) {
  return new DeleteEmployee({ unitOfWork: f.uow, clock: f.clock }).execute({
    currentUser: f.actor(actor),
    userId,
  });
}

beforeEach(async () => {
  f = new AuthFixture("2027-01-04T10:00:00+02:00");
  mikko = await f.seedUser({ email: "mikko@taksimikkeli.com", role: "SuperAdmin", name: "Mikko" });
  matti = await f.seedUser({ email: "matti@taksimikkeli.com" });
});

describe("DeleteEmployee", () => {
  it("merkitsee poistetuksi, säilyttää nimen ja mitätöi tokenit", async () => {
    const { refreshToken } = await f.login("matti@taksimikkeli.com");

    const result = await remove(matti.id); // spec 003 A3, A4

    expect(result.ok).toBe(true);
    const saved = await f.uow.users.findById(matti.id);
    expect(saved?.deletedAt).toEqual(f.clock.now());
    expect(saved?.name).toBe("Matti Virtanen");
    expect((await f.storedToken(refreshToken))?.isRevoked).toBe(true);
  });

  it("hylkää työntekijän kutsun", async () => {
    const liisa = await f.seedUser({ email: "liisa@taksimikkeli.com" });

    expect(await remove(matti.id, liisa)).toMatchObject({ error: { code: "FORBIDDEN" } }); // spec 003 H1
    expect((await f.uow.users.findById(matti.id))?.isDeleted).toBe(false);
  });

  it("hylkää itsensä ja toisen SuperAdminin poiston", async () => {
    const other = await f.seedUser({ email: "toinen@taksimikkeli.com", role: "SuperAdmin" });

    for (const id of [mikko.id, other.id]) {
      expect(await remove(id)).toMatchObject({ error: { code: "SUPERADMIN_PROTECTED" } }); // spec 003 H10
      expect((await f.uow.users.findById(id))?.isDeleted).toBe(false);
    }
  });

  it("hylkää tuntemattoman ja jo poistetun käyttäjän", async () => {
    await remove(matti.id);

    expect(await remove(matti.id)).toMatchObject({ error: { code: "USER_NOT_FOUND" } }); // spec 003 H13
    expect(await remove("tuntematon")).toMatchObject({ error: { code: "USER_NOT_FOUND" } });
  });
});
