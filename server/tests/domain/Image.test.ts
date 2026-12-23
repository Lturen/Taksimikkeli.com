import { describe, expect, it } from "vitest";
import { checkImageUpload, imageFileName } from "../../src/domain/blog/Image.js";

/** Kuva: sallittu tyyppi ja koko (B2) sekä tiedostonimi osoitetunnuksesta (B11). */

const MAX = 15 * 1024 * 1024;
const check = (type: "jpeg" | "png" | "webp" | null, sizeBytes: number, maxBytes = MAX) =>
  checkImageUpload({ type, sizeBytes }, { maxBytes });

describe("checkImageUpload", () => {
  it.each(["jpeg", "png", "webp"] as const)("hyväksyy tyypin %s tasan enimmäiskoossa", (type) => {
    expect(check(type, MAX).ok).toBe(true); // spec 006 A13, O7
  });

  it("hylkää tavun liian suuren", () => {
    expect(check("jpeg", MAX + 1)).toMatchObject({ error: { code: "IMAGE_TOO_LARGE" } }); // spec 006 H6
    expect(check("jpeg", 11, 10)).toMatchObject({ error: { code: "IMAGE_TOO_LARGE" } }); // asetustesti
  });

  it("hylkää tunnistamattoman tyypin", () => {
    expect(check(null, 10)).toMatchObject({ error: { code: "IMAGE_TYPE_NOT_ALLOWED" } }); // spec 006 H7, H8
  });
});

describe("imageFileName", () => {
  it.each([
    ["blogi", "uusi-mersu-kalustoon", 1, "blogi/uusi-mersu-kalustoon.webp"], // spec 006 A21
    ["blogi", "uusi-mersu-kalustoon", 2, "blogi/uusi-mersu-kalustoon-2.webp"], // spec 006 A22
    ["palvelut", "kela-kyydit", 1, "palvelut/kela-kyydit.webp"], // spec 007 A18
  ] as const)("%s/%s, kuva numero %i → %s", (folder, slug, number, expected) => {
    expect(imageFileName(folder, slug, number)).toBe(expected);
  });
});
