import { describe, expect, it } from "vitest";
import { LocalizedText } from "../../src/domain/shared/LocalizedText.js";

/** Arvo LocalizedText: suomi pakollinen, englanti valinnainen (P1, I1, A19). */

const LIMITS = { field: "title", maxLength: 100 };

function text(input: { fi: string; en?: string }): LocalizedText {
  const result = LocalizedText.create(input, LIMITS);
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

describe("LocalizedText.create", () => {
  it("siistii tekstit, ja pelkät välilyönnit englanniksi tarkoittavat puuttuvaa", () => {
    expect(text({ fi: " Kyydit ", en: " Rides " })).toMatchObject({ fi: "Kyydit", en: "Rides" });
    expect(text({ fi: "Kyydit", en: "  " }).en).toBeNull(); // spec 007 O8
    expect(text({ fi: "Kyydit" }).en).toBeNull();
  });

  it.each([{ fi: "" }, { fi: " \n ", en: "Rides" }])("hylkää ilman suomea: %j", (input) => {
    expect(LocalizedText.create(input, LIMITS)).toMatchObject({
      error: { code: "FINNISH_TEXT_REQUIRED", details: { field: "title" } },
    }); // spec 007 H3, 008 H3
  });

  it("tarkistaa pituuden kummallakin kielellä", () => {
    const long = "a".repeat(101);

    expect(LocalizedText.create({ fi: "a", en: "a".repeat(100) }, LIMITS).ok).toBe(true); // spec 007 A11
    for (const input of [{ fi: long }, { fi: "a", en: long }]) {
      expect(LocalizedText.create(input, LIMITS)).toMatchObject({
        error: {
          code: "FIELD_INVALID",
          details: { field: "title", reason: "tooLong", max: 100 },
        },
      }); // spec 007 H4, 008 H4
    }
  });
});

describe("LocalizedText.inLanguage", () => {
  it("palauttaa pyydetyn kielen, tai suomen, jos englanti puuttuu", () => {
    expect(text({ fi: "Kyydit", en: "Rides" }).inLanguage("en")).toEqual({
      text: "Rides",
      lang: "en",
    });
    expect(text({ fi: "Kyydit", en: "Rides" }).inLanguage("fi")).toEqual({
      text: "Kyydit",
      lang: "fi",
    });
    expect(text({ fi: "Kyydit" }).inLanguage("en")).toEqual({ text: "Kyydit", lang: "fi" }); // spec 007 A3
  });
});
