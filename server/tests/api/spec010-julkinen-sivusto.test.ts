import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApiClient, MATTI, MIKKO } from "./apiClient.js";
import { createTestApp, type TestApp } from "./testApp.js";

/**
 * Speksi 010 – Julkinen sivusto: backendin osuus (rajapinta.md, /api/site ja /api/settings).
 * Navigaatio, kieli, evästeruutu ja 404-sivu (A1, A2, A5, A8–A19, H1, H4, H5) testataan kansiossa web/tests.
 */

const NOW = "2027-01-04T12:00:00+02:00";

let t: TestApp;
let api: ApiClient;

beforeAll(() => {
  t = createTestApp({ now: NOW });
  api = new ApiClient(t);
});

beforeEach(async () => {
  await t.resetDatabase();
  await t.resetUploads();
  t.clock.set(NOW);
  await api.seedStaff();
  for (const [fi, visible] of [
    ["Perus taksipalvelu", true],
    ["Kela-kyydit", true],
    ["Joulukyydit", false],
  ] as const) {
    await api.okForm(MIKKO, "post", "/api/services", {
      title: { fi },
      description: { fi: "Kuvaus" },
      visible,
    });
  }
  await api.okForm(MIKKO, "post", "/api/vehicles", {
    name: "Mercedes-Benz E",
    registrationNumber: "ABC-123",
    taxiNumber: "12944",
    seats: 4,
  });
  await api.ok(MIKKO, "post", "/api/announcements", {
    title: { fi: "Joulu" },
    content: { fi: "Ajamme jouluna" },
  });
  await api.okForm(MATTI, "post", "/api/blog-posts", {
    title: "Airport rides",
    content: "Text",
    language: "en",
    showAuthorName: false,
  });
});

afterAll(async () => {
  await t.close();
});

describe("spec 010 – backendin osuus", () => {
  it("A3: etusivun tiedot kirjautumatta", async () => {
    const home = await api.ok(null, "get", "/api/site/home?lang=fi"); // spec 010 A3

    expect(Object.keys(home).sort()).toEqual(["announcements", "fleet", "services"]);
    expect(home.announcements).toHaveLength(1);
    expect(home.services.map((s: { slug: string }) => s.slug)).toEqual([
      "perus-taksipalvelu",
      "kela-kyydit",
    ]);
    expect(home.fleet).toEqual([
      { name: "Mercedes-Benz E", seats: 4, taxiNumber: "12944", image: null },
    ]);
  });

  it("A6: puuttuva englanninkielinen teksti merkitään suomeksi", async () => {
    const home = await api.ok(null, "get", "/api/site/home?lang=en"); // spec 010 A6

    expect(home.announcements[0].title).toEqual({ text: "Joulu", lang: "fi" });
  });

  it("kieli on pakollinen ja fi tai en", async () => {
    for (const path of ["/api/site/home", "/api/site/home?lang=de"]) {
      const res = await api.call(null, "get", path);
      expect([res.status, res.body.code]).toEqual([400, "INVALID_REQUEST"]); // rajapinta.md, Kieli
    }
  });

  it("sivukartan tiedot: vain näkyvät palvelut ja postausten kieli", async () => {
    expect(await api.ok(null, "get", "/api/site/sitemap")).toEqual({
      services: [
        { slug: "perus-taksipalvelu", updatedAt: NOW },
        { slug: "kela-kyydit", updatedAt: NOW },
      ],
      blogPosts: [{ slug: "airport-rides", language: "en", updatedAt: NOW }],
    });
  });

  it("julkiset asetukset: rajat lomakkeille, ei palvelimen arvoja", async () => {
    expect(await api.ok(null, "get", "/api/settings")).toEqual({
      passwordMinLength: 8,
      passwordMaxLength: 128,
      userNameMaxLength: 100,
      emailMaxLength: 100,
      vehicleNameMaxLength: 100,
      registrationNumberMaxLength: 10,
      taxiNumberMaxLength: 10,
      maxSeats: 8,
      shiftMaxHours: 24,
      shiftInfoMaxLength: 500,
      calendarMaxRangeDays: 62,
      noteMaxLength: 2500,
      blogTitleMaxLength: 150,
      blogContentMaxLength: 10_000,
      imageMaxBytes: 15_728_640,
      imageAltMaxLength: 150,
      serviceTitleMaxLength: 100,
      serviceDescriptionMaxLength: 2000,
      announcementTitleMaxLength: 100,
      announcementContentMaxLength: 2000,
      rideOrderNameMaxLength: 100,
      rideOrderPhoneMinLength: 5,
      rideOrderPhoneMaxLength: 20,
      rideOrderAddressMaxLength: 200,
      rideOrderDetailsMaxLength: 1000,
      rideOrderMessageMaxLength: 1000,
      pickupMinHoursAhead: 2,
      pickupMaxMonthsAhead: 3,
    });
  });

  it("tietosuoja: julkiset vastaukset eivät sisällä sisäisiä tietoja", async () => {
    const bodies = await Promise.all(
      [
        "/api/site/home?lang=fi",
        "/api/site/services?lang=fi",
        "/api/site/blog",
        "/api/site/sitemap",
        "/api/settings",
        "/api/ride-orders/options",
      ].map((path) => api.ok(null, "get", path)),
    );

    const text = JSON.stringify(bodies);
    // Nimet, sähköpostit, rekisterinumero ja piilotettu palvelu (rajapinta.md, Tietoja, joita…)
    expect(text).not.toMatch(/Matti|Mikko|@taksimikkeli|ABC-123|Joulukyydit|InUse|passwordHash/);
  });
});
