import { describe, expect, it } from "vitest";
import { Slug } from "../../src/domain/shared/Slug.js";

/** Arvo Slug: osoitetunnus otsikosta (P7, B12). */

describe("Slug.fromTitle", () => {
  it.each([
    ["Uusi Mersu kalustoon!", "uusi-mersu-kalustoon"], // spec 006 A18
    ["Lentokenttäkyydit", "lentokenttakyydit"], // spec 007 A13
    ["Kela-kyydit", "kela-kyydit"], // spec 007 A16
    ["Kela kyydit", "kela-kyydit"],
    ["Airport rides in winter", "airport-rides-in-winter"], // spec 006 A23
    ["Pitkät matkat", "pitkat-matkat"],
    ["ÅÄÖ åäö", "aao-aao"],
    ["  --Taksi & Mikkeli 24/7--  ", "taksi-mikkeli-24-7"],
    ["Ääkköset", "aakkoset"], // yhdistetty merkki (NFD), kuten macOS kirjoittaa
  ])("%s → %s", (title, expected) => {
    expect(Slug.fromTitle(title).value).toBe(expected);
    expect(Slug.fromTitle(title.normalize("NFD")).value).toBe(expected);
  });

  it.each(["!!!", "🚕", "Москва"])("%s ilman kelpaavia merkkejä saa tunnuksen sivu", (title) => {
    expect(Slug.fromTitle(title).value).toBe("sivu"); // A111
  });
});

describe("Slug.nextFree", () => {
  it.each([
    [[], "kela-kyydit"],
    [["kela-kyydit"], "kela-kyydit-2"], // spec 006 A20, 007 A16
    [["kela-kyydit", "kela-kyydit-2"], "kela-kyydit-3"],
    [["kela-kyydit-2"], "kela-kyydit"],
    [["kela-kyydit-ohje"], "kela-kyydit"],
  ])("varatut %j → %s", (taken, expected) => {
    expect(Slug.fromTitle("Kela-kyydit").nextFree(taken).value).toBe(expected);
  });
});
