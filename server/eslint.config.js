// ESLint: kerrosten suunta (arkkitehtuuri.md, Suunta) ja kielto 16 (ei any-tyyppiä).
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

/** Kerroskansio, jota ei saa importata. */
const layer = (name, message) => ({ group: [`**/${name}/**`, `**/${name}`], message });

/** Mikä tahansa npm-paketti tai node:-moduuli (ei suhteellinen polku). */
const anyPackage = (message) => ({ regex: "^[^.]", message });

export default defineConfig(
  { ignores: ["dist/", "node_modules/", "src/infrastructure/persistence/generated/"] },
  tseslint.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": ["error", { "ts-ignore": true }],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            anyPackage("Domain ei importtaa paketteja eikä node:-moduuleja."),
            layer("application", "Domain ei importtaa Applicationia."),
            layer("infrastructure", "Domain ei importtaa Infrastructurea."),
            layer("api", "Domain ei importtaa API:a."),
            layer("cli", "Domain ei importtaa komentoja."),
          ],
        },
      ],
    },
  },
  {
    files: ["src/application/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            anyPackage("Application importtaa vain Domainia (kielto 3)."),
            layer("infrastructure", "Application ei importtaa Infrastructurea."),
            layer("api", "Application ei importtaa API:a."),
            layer("cli", "Application ei importtaa komentoja."),
          ],
        },
      ],
    },
  },
  {
    files: ["src/infrastructure/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            layer("api", "Infrastructure ei importtaa API:a."),
            layer("cli", "Infrastructure ei importtaa komentoja."),
          ],
        },
      ],
    },
  },
  {
    files: ["src/api/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            layer(
              "infrastructure",
              "API ei importtaa Infrastructurea; vain main.ts kokoaa (kielto 4).",
            ),
            layer("cli", "API ei importtaa komentoja."),
          ],
        },
      ],
    },
  },
);
