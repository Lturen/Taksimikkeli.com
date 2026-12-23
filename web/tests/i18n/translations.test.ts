import { readFile } from "node:fs/promises";
import { beforeAll, describe, expect, it } from "vitest";

/** Käännökset: samat avaimet kummallakin kielellä ja jokaiselle virhekoodille teksti (010, ui.md). */

type Tree = { [key: string]: string | Tree };

const read = (path: string) => readFile(new URL(path, import.meta.url), "utf8");

/** Kaikki tekstit avaimineen, esim. `errors.LOGIN_FAILED`. */
function flatten(tree: Tree, prefix = ""): Map<string, string> {
  const texts = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    if (typeof value === "string") texts.set(prefix + key, value);
    else for (const [k, v] of flatten(value, `${prefix}${key}.`)) texts.set(k, v);
  }
  return texts;
}

let fi: Map<string, string>;
let en: Map<string, string>;
let codes: string[];

beforeAll(async () => {
  codes = [...(await read("../../../docs/rajapinta.md")).matchAll(/^\| `([A-Z_]+)` \|/gm)].map(
    (m) => m[1] ?? "",
  );
  fi = flatten(JSON.parse(await read("../../app/i18n/fi.json")) as Tree);
  en = flatten(JSON.parse(await read("../../app/i18n/en.json")) as Tree);
});

describe("käännökset", () => {
  it("samat avaimet, eikä tyhjiä tekstejä", () => {
    // i18nextin monikkomuodot (_one, _other) ovat kummassakin kielessä samat.
    expect([...en.keys()].sort()).toEqual([...fi.keys()].sort());
    for (const texts of [fi, en]) {
      expect([...texts].filter(([, text]) => text.trim() === "")).toEqual([]);
    }
  });

  it("samat muuttujat kummassakin kielessä", () => {
    const variables = (text = "") => (text.match(/\{\{[^}]+\}\}/g) ?? []).sort();
    for (const [key, text] of fi) expect(variables(en.get(key)), key).toEqual(variables(text));
  });

  it("jokaisella rajapinta.md:n virhekoodilla on käännös", () => {
    expect(codes.length).toBeGreaterThan(40);
    expect(codes.filter((code) => !fi.has(`errors.${code}`))).toEqual([]);
  });

  it("hintoja ei mainita", () => {
    for (const texts of [fi, en]) {
      expect([...texts].filter(([, text]) => /\d\s?€|€\s?\d/.test(text))).toEqual([]); // A8
    }
  });
});
