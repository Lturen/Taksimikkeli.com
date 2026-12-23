import { describe, expect, it } from "vitest";
import { Email } from "../../src/domain/shared/Email.js";

/**
 * Arvo Email: sääntö K2 (muoto, A105) ja normalisointi pienille kirjaimille (K1).
 * Enimmäispituus on asetus EMAIL_MAX_LENGTH (100), joka annetaan parametrina (kielto 7).
 */

const limits = { maxLength: 100 };
describe("Email", () => {
  describe("kelpaa", () => {
    it("hyväksyy tavallisen sähköpostin sellaisenaan", () => {
      const result = Email.create("matti@taksimikkeli.com", limits);

      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.value).toBe("matti@taksimikkeli.com");
    });

    it("poistaa välilyönnit alusta ja lopusta ja muuttaa kirjaimet pieniksi", () => {
      const result = Email.create(" Matti@Taksimikkeli.com ", limits); // spec 001 A3

      expect(result.ok).toBe(true);
      if (result.ok) expect(result.value.value).toBe("matti@taksimikkeli.com");
    });

    it("pitää kirjainkoolta eroavat sähköpostit samana arvona", () => {
      const a = Email.create("matti@taksimikkeli.com", limits);
      const b = Email.create("MATTI@taksimikkeli.com", limits); // spec 001 A3, K1

      expect(a.ok && b.ok).toBe(true);
      if (a.ok && b.ok) expect(a.value.equals(b.value)).toBe(true);
    });

    it("pitää eri sähköpostit eri arvoina", () => {
      const a = Email.create("matti@taksimikkeli.com", limits);
      const b = Email.create("liisa@taksimikkeli.com", limits);

      expect(a.ok && b.ok).toBe(true);
      if (a.ok && b.ok) expect(a.value.equals(b.value)).toBe(false);
    });

    it("hyväksyy 100 merkin sähköpostin", () => {
      const raw = `${"a".repeat(50)}@${"b".repeat(45)}.com`; // A105: raja-arvo

      expect(raw).toHaveLength(100);
      expect(Email.create(raw, limits).ok).toBe(true);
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
      const result = Email.create(raw, limits); // K2, A105

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("INVALID_EMAIL");
    });

    it("hylkää 101 merkin sähköpostin", () => {
      const raw = `${"a".repeat(50)}@${"b".repeat(46)}.com`; // A105: raja-arvo

      expect(raw).toHaveLength(101);
      const result = Email.create(raw, limits);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe("INVALID_EMAIL");
    });

    it("laskee pituuden vasta välilyöntien poiston jälkeen", () => {
      const raw = `  ${"a".repeat(50)}@${"b".repeat(45)}.com  `; // 100 merkkiä + välilyönnit

      expect(Email.create(raw, limits).ok).toBe(true);
    });

    it("käyttää annettua rajaa eikä koodiin kirjoitettua", () => {
      const raw = `${"a".repeat(20)}@${"b".repeat(15)}.com`; // 40 merkkiä

      expect(Email.create(raw, { maxLength: 40 }).ok).toBe(true);
      expect(Email.create(raw, { maxLength: 39 }).ok).toBe(false); // kielto 7
    });

    it("kertoo virheen suomeksi", () => {
      const result = Email.create("matti@", limits); // spec 001 H5

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.message).toBe("Sähköpostin muoto on virheellinen.");
    });
  });

  it("palauttaa tallennetun arvon tarkistamatta sitä uudelleen", () => {
    const email = Email.restore("matti@taksimikkeli.com");

    expect(email.value).toBe("matti@taksimikkeli.com");
  });
});
