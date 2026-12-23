import { describe, expect, it } from "vitest";
import { BlogPost } from "../../src/domain/blog/BlogPost.js";

/** Entiteetti BlogPost: tekstit (B1), ajat (B5), kuvateksti (B9), näytettävä nimi (B10) ja kieli (B13). */

const NOW = new Date("2027-01-04T12:00:00+02:00");
const LATER = new Date("2027-01-05T12:00:00+02:00");
const LIMITS = { titleMaxLength: 150, contentMaxLength: 10_000, imageAltMaxLength: 150 };
const IMAGE = { fileName: "blogi/uusi-mersu.webp", width: 1600, height: 1200 };
const CONTENT = {
  title: "Uusi Mersu",
  content: "Eka kappale\n\nToka kappale",
  language: "fi" as const,
  showAuthorName: false,
  image: null as typeof IMAGE | null,
  imageAlt: null as string | null,
};

const publish = (overrides: Partial<typeof CONTENT> = {}) =>
  BlogPost.publish(
    { id: "p1", authorId: "matti", slug: "uusi-mersu", ...CONTENT, ...overrides },
    LIMITS,
    NOW,
  );

function post(overrides: Partial<typeof CONTENT> = {}): BlogPost {
  const result = publish(overrides);
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

describe("BlogPost.publish", () => {
  it("siistii tekstit, säilyttää kappaleet ja asettaa julkaisuajan", () => {
    const p = post({ title: " Uusi Mersu ", content: "\n Eka\n\nToka \n" }); // spec 006 A12, O3

    expect(p).toMatchObject({
      title: "Uusi Mersu",
      content: "Eka\n\nToka",
      publishedAt: NOW,
      editedAt: null,
      authorId: "matti",
      slug: "uusi-mersu",
    });
  });

  it.each([
    [{ title: "a" }, "OK"], // spec 006 A13
    [{ title: "a".repeat(150) }, "OK"],
    [{ content: "a".repeat(10_000) }, "OK"],
    [{ title: " " }, "title required"], // spec 006 H4
    [{ title: "a".repeat(151) }, "title tooLong"],
    [{ content: "\n" }, "content required"], // spec 006 H5
    [{ content: "a".repeat(10_001) }, "content tooLong"],
    [{ image: IMAGE, imageAlt: "a".repeat(150) }, "OK"], // spec 006 A17
    [{ image: IMAGE, imageAlt: "a".repeat(151) }, "imageAlt tooLong"], // spec 006 H14
  ])("tarkistaa rajat (tapaus %#)", (overrides, expected) => {
    const result = publish(overrides);

    const actual = result.ok
      ? "OK"
      : `${result.error.details?.["field"]} ${result.error.details?.["reason"]}`;
    expect(actual).toBe(expected);
  });

  it("hylkää kuvatekstin ilman kuvaa, tyhjä kuvateksti on puuttuva", () => {
    expect(publish({ imageAlt: "Auto" })).toMatchObject({
      error: { code: "FIELD_INVALID", details: { field: "imageAlt" } },
    }); // spec 006 H14
    expect(post({ imageAlt: "  " }).imageAlt).toBeNull();
  });
});

describe("BlogPost.edit", () => {
  it("muuttaa sisällön ja muokkausajan, ei osoitetta, kirjoittajaa eikä julkaisuaikaa", () => {
    const p = post();

    expect(p.edit({ ...CONTENT, title: "Uusi Mercedes" }, LIMITS, LATER).ok).toBe(true); // spec 006 A5, A19

    expect(p).toMatchObject({
      title: "Uusi Mercedes",
      slug: "uusi-mersu",
      authorId: "matti",
      publishedAt: NOW,
      editedAt: LATER,
    });
  });

  it("virheellinen muokkaus ei muuta mitään", () => {
    const p = post();
    const before = p.toProps();

    expect(p.edit({ ...CONTENT, title: "Uusi", content: " " }, LIMITS, LATER).ok).toBe(false);
    expect(p.toProps()).toEqual(before);
  });
});

describe("BlogPost.byline", () => {
  it("on yrityksen nimi, ellei kirjoittaja näytä omaansa", () => {
    const byline = (p: BlogPost) => p.byline("Matti Virtanen", "VO-LA Verner Oy");

    expect(byline(post())).toBe("VO-LA Verner Oy"); // spec 006 A1
    expect(byline(post({ showAuthorName: true }))).toBe("Matti Virtanen"); // spec 006 A14
  });
});

describe("BlogPost.nextImageNumber", () => {
  it("kasvaa joka kuvalla eikä palaa, vaikka kuva poistetaan välissä", () => {
    const p = post();
    expect(p.nextImageNumber).toBe(1);

    p.edit({ ...CONTENT, image: IMAGE }, LIMITS, LATER);
    expect(p.nextImageNumber).toBe(2); // spec 006 A22

    p.edit({ ...CONTENT, title: "Vain otsikko", image: IMAGE }, LIMITS, LATER);
    expect(p.nextImageNumber).toBe(2); // sama kuva säilyi

    p.edit({ ...CONTENT, image: null }, LIMITS, LATER);
    expect(p.nextImageNumber).toBe(2); // A112: selaimen välimuistissa on yhä vanha kuva
  });
});
