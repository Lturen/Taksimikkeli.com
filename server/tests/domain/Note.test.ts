import { describe, expect, it } from "vitest";
import { Note } from "../../src/domain/notes/Note.js";

/** Entiteetti Note: sisältö (M1), liitokset (M2, M7) ja ajat (M6). */

const NOW = new Date("2027-01-04T12:00:00+02:00");
const LATER = new Date("2027-01-04T13:00:00+02:00");
const LIMITS = { contentMaxLength: 2500 };
const UNLINKED = { vehicleId: null, shiftId: null, date: null };

const create = (content: string, links: Partial<typeof UNLINKED> | object = {}) =>
  Note.create({ id: "m1", authorId: "matti", content, ...UNLINKED, ...links }, LIMITS, NOW);

function note(links: object = {}): Note {
  const result = create("Kahvinkeitin rikki", links);
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

describe("Note.create", () => {
  it("poistaa välilyönnit ja tyhjät rivit alusta ja lopusta, ei keskeltä", () => {
    const result = create("\n  eka\n\ntoka <b>x</b> \n"); // spec 011 A14, O2

    expect(result).toMatchObject({ ok: true, value: { content: "eka\n\ntoka <b>x</b>" } });
  });

  it.each([
    ["a", "OK"], // spec 011 A13
    ["a".repeat(2500), "OK"],
    ["🚕".repeat(2500), "OK"], // emoji on yksi merkki
    ["", "required"], // spec 011 H2
    [" \n ", "required"],
    ["a".repeat(2501), "tooLong"],
  ])("tarkistaa pituuden (tapaus %#)", (content, expected) => {
    const result = create(content);

    if (expected === "OK") expect(result.ok).toBe(true);
    else {
      expect(result).toMatchObject({
        error: { code: "FIELD_INVALID", details: { field: "content", reason: expected } },
      });
    }
  });

  it("liitokset ovat toisistaan riippumattomia", () => {
    const links = { vehicleId: "caddy", shiftId: "v1", date: "2027-01-05" };

    expect(note(links).toProps()).toMatchObject(links); // spec 011 A5
    expect(note().toProps()).toMatchObject(UNLINKED); // spec 011 A1
    expect(note().toProps()).toMatchObject({ createdAt: NOW, editedAt: null });
  });
});

describe("Note.edit", () => {
  it("muuttaa sisällön ja liitokset ja asettaa vain muokkausajan", () => {
    const n = note({ vehicleId: "caddy" });

    const result = n.edit({ content: "Korjattu", ...UNLINKED, date: "2027-01-05" }, LIMITS, LATER); // spec 011 A7

    expect(result.ok).toBe(true);
    expect(n.toProps()).toEqual({
      id: "m1",
      authorId: "matti",
      content: "Korjattu",
      vehicleId: null,
      shiftId: null,
      date: "2027-01-05",
      createdAt: NOW,
      editedAt: LATER,
    });
  });

  it("virheellinen sisältö ei muuta mitään", () => {
    const n = note();
    const before = n.toProps();

    expect(n.edit({ content: " ", ...UNLINKED }, LIMITS, LATER).ok).toBe(false); // spec 011 H2
    expect(n.toProps()).toEqual(before);
  });
});

describe("Note.detachShift", () => {
  it("irrottaa vuoron muttei muita liitoksia eikä merkitse muokatuksi", () => {
    const n = note({ shiftId: "v1", vehicleId: "caddy" });

    n.detachShift(); // spec 011 A10, M7

    expect(n.toProps()).toMatchObject({ shiftId: null, vehicleId: "caddy", editedAt: null });
  });
});
