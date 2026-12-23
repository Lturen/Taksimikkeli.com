// ESLint: frontendin suunta ja kiellot (arkkitehtuuri.md, Frontend: Suunta ja Frontendin kiellot).
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";

const noFetch = { name: "fetch", message: "Vain api/ kutsuu fetchiä (Suunta)." };

export default defineConfig(
  { ignores: ["build/", "node_modules/", ".react-router/"] },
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
    files: ["app/**/*.{ts,tsx}"],
    ignores: ["app/api/**"],
    rules: { "no-restricted-globals": ["error", noFetch] },
  },
  {
    files: ["app/**/*.{ts,tsx}"],
    ignores: ["app/routes/**", "app/routes.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["**/routes/**"], message: "Muut kansiot eivät käytä reittejä." }] },
      ],
    },
  },
  {
    files: ["app/**/*.{ts,tsx}"],
    ignores: ["app/seo/structuredData.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "Käyttäjän teksti näytetään tekstinä (kielto 11).",
        },
      ],
    },
  },
);
