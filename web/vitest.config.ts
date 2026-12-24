import { defineConfig } from "vitest/config";

/**
 * Testit (arkkitehtuuri.md, Frontendin testit). React Routerin lisäosaa ei käytetä tässä:
 * `*.test.tsx` ajetaan jsdomissa, ja `*.test.ts` Nodessa (palvelinpiirto käynnistää oman Viten).
 */
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    // Ensimmäinen testi kääntää koko sovelluksen, mikä kestää hitaalla koneella yli oletuksen 5 s.
    testTimeout: 30_000,
    env: {
      API_INTERNAL_URL: "http://api.test",
      PUBLIC_SITE_URL: "https://taksimikkeli.com",
      GA_MEASUREMENT_ID: "G-TEST",
      // Kävijän kone voi olla missä tahansa: ajat näytetään silti Suomen aikana (ui.md, Kielet).
      TZ: "America/New_York",
      CONSENT_MAX_AGE_DAYS: "365",
      DEFAULT_OG_IMAGE: "/og-default.jpg",
    },
    projects: [
      {
        extends: true,
        test: { name: "palvelin", include: ["tests/**/*.test.ts"], environment: "node" },
      },
      {
        extends: true,
        test: {
          name: "selain",
          include: ["tests/**/*.test.tsx"],
          environment: "jsdom",
          setupFiles: ["tests/support/setupBrowser.ts"],
        },
      },
    ],
  },
});
