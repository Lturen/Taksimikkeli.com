import { describe, expect, it } from "vitest";
import { Email } from "../../src/domain/shared/Email.js";

/**
 * Arvo Email: sääntö K2 (muoto) ja normalisointi pienille kirjaimille (K1).
 * Muodon tarkka määritelmä odottaa vastausta A105 (Domain.md); tähän asti oletus.
 */
describe("Email", () => {
  describe("kelpaa", () => {
    it("hyväksyy tavallisen sähköpostin sellaisenaan", () => {
      const result = Email.create("matti@taksimikkeli.com");

      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.value).toBe("matti@taksimikkeli.com");
    });

    it("poistaa välilyönnit alusta ja lopusta ja muuttaa kirjaimet pieniksi", () => {
      const result = Email.create(" Matti@Taksimikkeli.com "); // spec 001 A3

      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.value).toBe("matti@taksimikkeli.com");
    });

    it("pitää kirjainkoolta eroavat sähköpostit samana arvona", () => {
      const a = Email.create("matti@taksimikkeli.com");
      const b = Email.create("MATTI@taksimikkeli.com"); // spec 001 A3, K1

      expect(a.ok && b.ok).toBe(true);
      if (a.ok && b.ok) expect(a.value.equals(b.value)).toBe(true);
    });

    it("pitää eri sähköpostit eri arvoina", () => {
      const a = Email.create("matti@taksimikkeli.com");
      const b = Email.create("liisa@taksimikkeli.com");

      expect(a.ok && b.ok).toBe(true);
      if (a.ok && b.ok) expect(a.value.equals(b.value)).toBe(false);
    });

    it("hyväksyy 254 merkin sähköpostin", () => {
      const raw = `${"a".repeat(64)}@${"b".repeat(185)}.com`; // A105 oletus: raja-arvo

      expect(raw).toHaveLength(254);
      expect(Email.create(raw).ok).toBe(true);
    });
  });

  describe("hylkää", () => {
    it.each([
      ["matti@", "verkkotunnus puuttuu"], // spec 001 H5, H14
      ["", "tyhjä"],
      ["   ", "pelkät välilyönnit"],
      ["matti", "@ puuttuu"],
      ["@taksimikkeli.com", "nimiosa puuttuu"],
      ["matti@@taksimikkeli.com", "kaksi @-merkkiä"],
      ["matti@taksi@mikkeli.com", "kaksi @-merkkiä eri kohdissa"],
      ["matti@taksimikkeli", "verkkotunnuksesta puuttuu piste"],
      ["matti@.com", "piste verkkotunnuksen alussa"],
      ["matti@taksimikkeli.", "piste verkkotunnuksen lopussa"],
      ["matti virtanen@taksimikkeli.com", "välilyönti keskellä"],
    ])("hylkää muodon %j (%s)", (raw) => {
      const result = Email.create(raw); // K2, A105 oletus

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("INVALID_EMAIL");
    });

    it("hylkää 255 merkin sähköpostin", () => {
      const raw = `${"a".repeat(64)}@${"b".repeat(186)}.com`; // A105 oletus: raja-arvo

      expect(raw).toHaveLength(255);
      const result = Email.create(raw);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("INVALID_EMAIL");
    });

    it("kertoo virheen suomeksi", () => {
      const result = Email.create("matti@"); // spec 001 H5

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.message).toBe("Sähköpostin muoto on virheellinen.");
    });
  });
});
