import { describe, expect, it } from "vitest";
import { ServiceOffering } from "../../src/domain/services/ServiceOffering.js";

/** Entiteetti ServiceOffering: tekstit (P1), kuva (P5, B9), näkyvyys ja pysyvä tunnus (P7). */

const NOW = new Date("2027-01-04T12:00:00+02:00");
const LATER = new Date("2027-01-05T12:00:00+02:00");
const LIMITS = { titleMaxLength: 100, descriptionMaxLength: 2000, imageAltMaxLength: 150 };
const IMAGE = { fileName: "palvelut/kela-kyydit.webp", width: 800, height: 600 };

interface Input {
  title: { fi: string; en?: string };
  description: { fi: string; en?: string };
  visible: boolean;
  image: typeof IMAGE | null;
  imageAlt: { fi: string; en?: string } | null;
}
const INPUT: Input = {
  title: { fi: "Kela-kyydit" },
  description: { fi: "Kyydit Kelan korvaamana" },
  visible: true,
  image: null,
  imageAlt: null,
};

const create = (overrides: Partial<Input> = {}) =>
  ServiceOffering.create(
    { id: "s1", slug: "kela-kyydit", position: 3, ...INPUT, ...overrides },
    LIMITS,
    NOW,
  );

function service(): ServiceOffering {
  const result = create();
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

describe("ServiceOffering.create", () => {
  it("luo palvelun annettuun paikkaan", () => {
    expect(service()).toMatchObject({
      slug: "kela-kyydit",
      position: 3,
      visible: true,
      createdAt: NOW,
      editedAt: null,
      image: null,
      imageAlt: null,
    }); // spec 007 A1
  });

  it.each<[Partial<Input>, string]>([
    [{ title: { fi: "a".repeat(100), en: "a" } }, "OK"], // spec 007 A11
    [{ description: { fi: "a", en: "a".repeat(2000) } }, "OK"],
    [{ title: { fi: "", en: "Kela rides" } }, "FINNISH_TEXT_REQUIRED title"], // spec 007 H3
    [{ description: { fi: " ", en: "x" } }, "FINNISH_TEXT_REQUIRED description"],
    [{ title: { fi: "a".repeat(101) } }, "FIELD_INVALID title"], // spec 007 H4
    [{ description: { fi: "a", en: "a".repeat(2001) } }, "FIELD_INVALID description"],
    [{ image: IMAGE, imageAlt: { fi: "Taksi", en: "Taxi" } }, "OK"], // spec 007 O6
    [{ image: IMAGE, imageAlt: { fi: "a".repeat(151) } }, "FIELD_INVALID imageAlt"], // B9
    [{ imageAlt: { fi: "Taksi" } }, "FIELD_INVALID imageAlt"], // B9: ei kuvaa
  ])("tarkistaa tekstit (tapaus %#)", (overrides, expected) => {
    const result = create(overrides);

    expect(result.ok ? "OK" : `${result.error.code} ${result.error.details?.["field"]}`).toBe(
      expected,
    );
  });
});

describe("ServiceOffering.update", () => {
  it("muuttaa tekstit ja näkyvyyden, ei osoitetta eikä paikkaa", () => {
    const s = service();
    const changed = { ...INPUT, title: { fi: "Kela-taksi Mikkeli" }, visible: false };

    expect(s.update(changed, LIMITS, LATER).ok).toBe(true); // spec 007 A6, A15

    expect(s).toMatchObject({ slug: "kela-kyydit", position: 3, visible: false, editedAt: LATER });
    expect(s.title.fi).toBe("Kela-taksi Mikkeli");
  });

  it("virheellinen muutos ei muuta mitään", () => {
    const s = service();
    const before = s.toProps();

    expect(s.update({ ...INPUT, description: { fi: "" } }, LIMITS, LATER).ok).toBe(false);
    expect(s.toProps()).toEqual(before);
  });

  it("seuraavan kuvan numero kasvaa vain, kun kuva vaihtuu", () => {
    const s = service();
    s.update({ ...INPUT, image: IMAGE }, LIMITS, LATER);
    s.update({ ...INPUT, image: null }, LIMITS, LATER);

    expect(s.nextImageNumber).toBe(2); // spec 007 A19, A112
  });
});

describe("ServiceOffering.moveTo", () => {
  it("vaihtaa paikan merkitsemättä palvelua muokatuksi", () => {
    const s = service();

    s.moveTo(1); // spec 007 A7

    expect(s).toMatchObject({ position: 1, editedAt: null });
  });
});
