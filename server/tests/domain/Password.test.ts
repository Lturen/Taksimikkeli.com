import { describe, expect, it } from "vitest";
import { Password } from "../../src/domain/users/Password.js";

/**
 * Arvo Password: sääntö K3b. Backend saa frontilta vain salasanan SHA-256-tiivisteen,
 * 64 heksamerkkiä pienillä kirjaimilla (rajapinta.md, POST /api/auth/login).
 * Pituus (K3) ei kuulu tänne, koska backend ei näe alkuperäistä salasanaa (ADR 0003).
 */

// SHA-256("Taksi-2026"), tämän speksin esimerkkisalasana.
const TAKSI_2026_SHA256 = "1b7730e0654b2886c49ba1bd34ad3a722142190d86b41b5e01bd74fad1acc8cb";

describe("Password", () => {
  describe("kelpaa", () => {
    it("hyväksyy 64 heksamerkin tiivisteen pienillä kirjaimilla", () => {
      const result = Password.create(TAKSI_2026_SHA256); // spec 001 A5

      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.value).toBe(TAKSI_2026_SHA256);
    });

    it("hyväksyy tiivisteen, jossa on vain numeroita", () => {
      expect(Password.create("0".repeat(64)).ok).toBe(true);
    });
  });

  describe("hylkää", () => {
    it.each([
      ["Taksi-2026", "selväkielinen salasana"], // spec 001 H6
      [`${"a".repeat(63)}g`, "64 merkkiä, joista yksi ei ole heksamerkki"], // spec 001 H7
      [
        "$2b$12$abcdefghijklmnopqrstuuOw8b0q7eQqHkZ1m2n3o4p5q6r7s8t9u",
        "tietokannasta vuotanut bcrypt-tiiviste",
      ], // spec 001 H10
      ["", "tyhjä"],
      ["a".repeat(63), "63 heksamerkkiä"],
      ["a".repeat(65), "65 heksamerkkiä"],
      [TAKSI_2026_SHA256.toUpperCase(), "isot heksamerkit"],
      [` ${TAKSI_2026_SHA256}`, "välilyönti alussa, arvoa ei siistitä (O7)"],
      [`${TAKSI_2026_SHA256}\n`, "rivinvaihto lopussa"],
    ])("hylkää arvon %j (%s)", (raw) => {
      const result = Password.create(raw); // K3b

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("INVALID_REQUEST");
    });

    it("ei toista hylättyä arvoa virheessä, jottei salasana päädy lokiin tai vastaukseen", () => {
      const result = Password.create("Taksi-2026"); // spec 001 H6

      expect(result.ok).toBe(false);
      if (!result.ok) expect(JSON.stringify(result.error)).not.toContain("Taksi-2026");
    });
  });
});
