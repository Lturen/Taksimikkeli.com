import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Arkkitehtuuritesti (arkkitehtuuri.md, Testit): Domain ja Application eivät importtaa
 * paketteja, node:-moduuleja eivätkä ulompia kerroksia. Varmistaa saman kuin ESLint,
 * vaikka lint jäisi ajamatta.
 */

const SRC = join(import.meta.dirname, "..", "src");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.name.endsWith(".ts") ? [path] : [];
  });
}

function importsOf(file: string): string[] {
  const text = readFileSync(file, "utf8");
  const specifiers = text.matchAll(
    /(?:import|export)\s[^"']*?from\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g,
  );
  return [...specifiers].map((m) => m[1] ?? m[2] ?? "");
}

function violations(layerDir: string, forbiddenLayers: string[]): string[] {
  return sourceFiles(join(SRC, layerDir)).flatMap((file) =>
    importsOf(file)
      .filter(
        (spec) => !spec.startsWith(".") || forbiddenLayers.some((l) => spec.includes(`/${l}/`)),
      )
      .map((spec) => `${relative(SRC, file)}: ${spec}`),
  );
}

describe("kerrosten suunta", () => {
  it("Domain ei importtaa paketteja, node:-moduuleja eikä muita kerroksia", () => {
    expect(violations("domain", ["application", "infrastructure", "api", "cli"])).toEqual([]);
  });

  it("Application importtaa vain Domainia", () => {
    expect(violations("application", ["infrastructure", "api", "cli"])).toEqual([]);
  });

  it("Domainissa ja Applicationissa ei lueta konetta kelloa (kielto 5)", () => {
    const offenders = ["domain", "application"].flatMap((layer) =>
      sourceFiles(join(SRC, layer))
        .filter((file) => /new Date\(\)|Date\.now\(\)/.test(readFileSync(file, "utf8")))
        .map((file) => relative(SRC, file)),
    );
    expect(offenders).toEqual([]);
  });
});
