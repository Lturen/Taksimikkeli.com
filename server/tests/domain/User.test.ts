import { describe, expect, it } from "vitest";
import { Email } from "../../src/domain/shared/Email.js";
import { User } from "../../src/domain/users/User.js";

/** Entiteetti User: nimen raja-arvot (003 O3) ja muutokset (K6, K8, K12, K13). */

const NOW = new Date("2027-01-05T10:00:00+02:00");
const LIMITS = { nameMaxLength: 100 };

function matti(): User {
  return User.restore({
    id: "00000000-0000-4000-8000-000000000001",
    name: "Matti Virtanen",
    email: Email.restore("matti@taksimikkeli.com"),
    passwordHash: "vanha",
    role: "Admin",
    createdAt: NOW,
    deletedAt: null,
  });
}

describe("User.validateName", () => {
  it.each([1, 100])("hyväksyy %i merkin nimen", (length) => {
    expect(User.validateName("a".repeat(length), 100).ok).toBe(true); // spec 003 A9
  });

  it.each([
    ["", "required"],
    ["   ", "required"],
    ["a".repeat(101), "tooLong"],
  ])("hylkää nimen %j", (name, reason) => {
    const result = User.validateName(name, 100); // spec 003 H6

    expect(result).toMatchObject({
      ok: false,
      error: { code: "FIELD_INVALID", details: { field: "name", reason } },
    });
  });
});

describe("User – muutokset", () => {
  it("muuttaa nimen ja sähköpostin ja siistii nimen", () => {
    const user = matti();

    const result = user.updateDetails(
      { name: "  Matti Vuori ", email: Email.restore("matti.v@taksimikkeli.com") },
      LIMITS,
    ); // spec 003 A11, K12

    expect(result.ok).toBe(true);
    expect(user.name).toBe("Matti Vuori");
    expect(user.email.value).toBe("matti.v@taksimikkeli.com");
  });

  it("ei muuta mitään, kun nimi on virheellinen", () => {
    const user = matti();

    const result = user.updateDetails(
      { name: " ", email: Email.restore("matti.v@taksimikkeli.com") },
      LIMITS,
    ); // spec 003 H19

    expect(result.ok).toBe(false);
    expect(user.toProps()).toEqual(matti().toProps());
  });

  it("vaihtaa salasanan tiivisteen ja sähköpostin", () => {
    const user = matti();

    user.changePasswordHash("uusi"); // K6
    user.changeEmail(Email.restore("uusi@taksimikkeli.com")); // K13

    expect(user.passwordHash).toBe("uusi");
    expect(user.email.value).toBe("uusi@taksimikkeli.com");
  });

  it("merkitsee poistetuksi ja säilyttää ensimmäisen poistohetken", () => {
    const user = matti();

    user.markDeleted(NOW); // K8
    user.markDeleted(new Date("2027-02-01T10:00:00+02:00"));

    expect(user.isDeleted).toBe(true);
    expect(user.deletedAt).toEqual(NOW);
    expect(user.name).toBe("Matti Virtanen");
  });
});
