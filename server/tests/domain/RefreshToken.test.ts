import { describe, expect, it } from "vitest";
import { RefreshToken } from "../../src/domain/auth/RefreshToken.js";

/**
 * Entiteetti RefreshToken: voimassaolo (J5) ja tilasiirtymät (J6 korvaus, J8 mitätöinti).
 * Kello annetaan parametrina (spec 002 O7); kellotesti siirtää hetkeä rajan yli.
 */

/** Maanantai 4.1.2027, Helsingin talviaika UTC+2. */
const monday = (time: string): Date => new Date(`2027-01-04T${time}:00+02:00`);
const nextMonday = (time: string): Date => new Date(`2027-01-11T${time}:00+02:00`);

function createToken(now = monday("10:00")): RefreshToken {
  return RefreshToken.create({
    id: "10000000-0000-4000-8000-000000000001",
    userId: "00000000-0000-4000-8000-000000000001",
    tokenHash: "hash-1",
    now,
    validForDays: 7,
  });
}

describe("RefreshToken – voimassaolo", () => {
  it("on voimassa 7 päivää luonnista", () => {
    const token = createToken();

    expect(token.expiresAt).toEqual(nextMonday("10:00")); // J5, spec 002 O1
  });

  it("on yhä voimassa seuraavana maanantaina kello 09:59", () => {
    const token = createToken();

    expect(token.isExpired(nextMonday("09:59"))).toBe(false); // spec 002 A5
    expect(token.isUsable(nextMonday("09:59"))).toBe(true);
  });

  it("on vanhentunut täsmälleen päättymishetkellä", () => {
    const token = createToken();

    expect(token.isExpired(nextMonday("10:00"))).toBe(true); // spec 002 H4, O1
    expect(token.isUsable(nextMonday("10:00"))).toBe(false);
  });

  it("käyttää annettua kestoa eikä koodiin kirjoitettua", () => {
    const token = RefreshToken.create({
      id: "id",
      userId: "user",
      tokenHash: "hash",
      now: monday("10:00"),
      validForDays: 1,
    }); // kielto 7

    expect(token.expiresAt).toEqual(new Date("2027-01-05T10:00:00+02:00"));
  });
});

describe("RefreshToken – korvaus uusimisessa (J6)", () => {
  it("merkitään korvatuksi, ja korvattu token ei enää kelpaa", () => {
    const token = createToken();

    const result = token.markReplaced(monday("10:05")); // spec 002 A3

    expect(result.ok).toBe(true);
    expect(token.isReplaced).toBe(true);
    expect(token.replacedAt).toEqual(monday("10:05"));
    expect(token.isUsable(monday("10:05"))).toBe(false);
  });

  it("ei korvaa jo korvattua tokenia toista kertaa", () => {
    const token = createToken();
    token.markReplaced(monday("10:05"));

    const second = token.markReplaced(monday("10:06")); // spec 002 H6

    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error.code).toBe("AUTH_REQUIRED");
    expect(token.replacedAt).toEqual(monday("10:05"));
  });

  it("ei korvaa mitätöityä tokenia", () => {
    const token = createToken();
    token.revoke(monday("10:05"));

    expect(token.markReplaced(monday("10:06")).ok).toBe(false); // spec 002 H7
  });

  it("ei korvaa vanhentunutta tokenia", () => {
    const token = createToken();

    expect(token.markReplaced(nextMonday("10:00")).ok).toBe(false); // spec 002 H4
  });
});

describe("RefreshToken – mitätöinti (J8)", () => {
  it("mitätöidään uloskirjautumisessa", () => {
    const token = createToken();

    token.revoke(monday("11:00")); // spec 002 A7

    expect(token.isRevoked).toBe(true);
    expect(token.revokedAt).toEqual(monday("11:00"));
    expect(token.isUsable(monday("11:00"))).toBe(false);
  });

  it("säilyttää ensimmäisen mitätöintihetken, jos mitätöidään uudelleen", () => {
    const token = createToken();
    token.revoke(monday("11:00"));

    token.revoke(monday("12:00")); // spec 002 O6: uloskirjautuminen onnistuu aina

    expect(token.revokedAt).toEqual(monday("11:00"));
  });

  it("voidaan mitätöidä myös vanhentuneena", () => {
    const token = createToken();

    token.revoke(nextMonday("12:00")); // spec 002 A9

    expect(token.isRevoked).toBe(true);
  });

  it("palauttaa tallennetun tilan sellaisenaan", () => {
    const token = RefreshToken.restore({
      id: "id",
      userId: "user",
      tokenHash: "hash",
      createdAt: monday("10:00"),
      expiresAt: nextMonday("10:00"),
      replacedAt: monday("10:30"),
      revokedAt: null,
    });

    expect(token.isReplaced).toBe(true);
    expect(token.isRevoked).toBe(false);
  });
});
