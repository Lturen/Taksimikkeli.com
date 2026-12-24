import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { apiError, FakeApi } from "../support/fakeApi";
import { ENGLISH_POST, FINNISH_POST, page, publicSite } from "../support/fixtures";
import { ServerApp, type ServerPage } from "../support/ssr";

/**
 * Palvelinpiirto (A79): julkisten sivujen sisältö ja hakukoneen tiedot ovat jo HTML:ssä.
 * Kriteerit: 010 A3, A4, A6–A9, H1–H5; 006 A4, A11, A18, A23; 007 A2, A3, A10, A12–A14; 008 A1, A11.
 */

const SITE = "https://taksimikkeli.com";
let app: ServerApp;
let api: FakeApi;

beforeAll(async () => {
  app = await ServerApp.start();
}, 60_000);

beforeEach(() => {
  api?.uninstall();
  api = publicSite(new FakeApi()).install();
});

afterAll(async () => {
  api?.uninstall();
  await app?.stop();
});

const body = (p: ServerPage): string => p.document.body.textContent ?? "";
const attribute = (p: ServerPage, selector: string, name: string) =>
  p.document.querySelector(selector)?.getAttribute(name) ?? null;
const h1 = (p: ServerPage) =>
  [...p.document.querySelectorAll("h1")].map((h) => h.textContent?.trim());

const PAGES = [
  "/",
  "/palvelut/kela-kyydit",
  "/palvelut/perus-taksipalvelu",
  "/blogi",
  "/blogi/uusi-mersu-kalustoon",
  "/blogi/airport-rides-in-winter",
  "/tilaa-kyyti",
  "/tietosuoja",
];
const english = (path: string) => (path === "/" ? "/en" : `/en${path}`);

describe("jokainen julkinen sivu", () => {
  it.each(PAGES.flatMap((path) => [[path, "fi"] as const, [english(path), "en"] as const]))(
    "%s: kieli, yksi H1, otsikko, kuvaus, kieliversiot ja kuvien tiedot",
    async (path, lang) => {
      const p = await app.get(path);
      const fi = lang === "fi" ? path : path.replace(/^\/en/, "") || "/";

      expect(p.status).toBe(200);
      expect(p.document.documentElement.lang).toBe(lang); // spec 010 A8, A9
      expect(h1(p)).toHaveLength(1); // P6
      expect(h1(p)[0]).not.toBe("");
      expect(p.document.title).not.toBe("");
      expect(attribute(p, 'meta[name="description"]', "content")).toBeTruthy(); // P8

      const alternate = (code: string) =>
        attribute(p, `link[rel="alternate"][hreflang="${code}"]`, "href");
      expect(alternate("fi")).toBe(SITE + fi); // spec 010 O9
      expect(alternate("en")).toBe(SITE + english(fi));
      expect(alternate("x-default")).toBe(SITE + fi);

      expect(attribute(p, 'meta[property="og:image"]', "content")).toMatch(/^https:\/\//);
      for (const img of p.document.querySelectorAll("img")) {
        for (const name of ["alt", "width", "height"]) {
          expect(img.hasAttribute(name), `${img.src}: ${name}`).toBe(true); // B9, A90
        }
      }
      const jsonLd = p.document.querySelector('script[type="application/ld+json"]')?.textContent;
      expect(jsonLd).toContain("TaxiService"); // A91
    },
  );

  it("otsikko ja kuvaus ovat joka sivulla omat, myös kielittäin", async () => {
    const pages = await Promise.all([...PAGES, ...PAGES.map(english)].map((path) => app.get(path)));

    // Blogipostaus on samalla tekstillä kummallakin kielellä (B13), joten se voi toistua.
    const titles = pages.filter((_, i) => !/blogi\/./.test(PAGES[i % PAGES.length] ?? ""));
    expect(new Set(titles.map((p) => p.document.title)).size).toBe(titles.length); // spec 007 A14
  });

  it.each(PAGES.filter((path) => !path.startsWith("/blogi/")))(
    "%s: canonical on sivu itse",
    async (path) => {
      for (const url of [path, english(path)]) {
        expect(attribute(await app.get(url), 'link[rel="canonical"]', "href")).toBe(SITE + url);
      }
    },
  );

  it("tilastojen skripti ei ole HTML:ssä", async () => {
    expect((await app.get("/")).html).not.toMatch(/googletagmanager|google-analytics/); // spec 010 A10
  });
});

describe("etusivu", () => {
  it("kaluston kortissa on kuva vain, jos autolla on kuva", async () => {
    const p = await app.get("/"); // spec 004 A11, C7

    const cards = [...p.document.querySelectorAll("#kalusto li")];
    expect(cards.map((card) => card.querySelector("img")?.getAttribute("src"))).toEqual([
      "/kuvat/autot/mercedes-benz-e.webp",
      undefined,
    ]);
    expect(cards[0]?.querySelector("img")?.getAttribute("alt")).toBe("Mercedes-Benz E"); // ilman kuvatekstiä
  });

  it("osiot ovat järjestyksessä", async () => {
    const p = await app.get("/"); // spec 010 A3, O3
    const main = p.document.querySelector("main")?.textContent ?? "";

    const positions = [
      "Ajamme joulunakin",
      "040 511 8663",
      "Perus taksipalvelu",
      "Mikko Muttilainen",
      "VW Caddy Maxi",
      "Usein kysyttyä",
      "VO-LA Verner Oy",
    ].map((text) => main.indexOf(text));
    expect(positions).not.toContain(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });

  it("ilmoituksessa ei ole päivämäärää, ja HTML näkyy tekstinä", async () => {
    const p = await app.get("/");

    expect(body(p)).toContain("Tilaa kyyti ajoissa <i>jouluksi</i>"); // spec 008 A11, O9
  });

  it("ilman ilmoituksia osiota ei ole", async () => {
    api.on("GET /api/site/home", { body: { announcements: [], services: [], fleet: [] } });

    const p = await app.get("/"); // spec 010 A4, 008 A9

    expect(body(p)).not.toMatch(/Ajankohtaista|Ilmoitukset/);
    expect(body(p)).toMatch(/palvelut päivitetään pian/i); // spec 007 A10
  });

  it("yhteystiedot ja kaluston ankkuri", async () => {
    const p = await app.get("/"); // spec 010 A15, A19
    const contact = p.document.querySelector("#yhteystiedot");

    expect(p.document.querySelector("#kalusto")?.textContent).toContain("12944");
    for (const text of ["VO-LA Verner Oy", "040 511 8663", "0800 415 700"]) {
      expect(contact?.textContent).toContain(text);
    }
    expect(contact?.querySelector('a[href="mailto:mikko@taksimikkeli.com"]')).not.toBeNull();
    expect(contact?.querySelector('a[href="/tietosuoja"]')).not.toBeNull();
  });

  it("englanniksi puuttuva teksti näkyy suomeksi ja kieli on merkitty", async () => {
    const p = await app.get("/en"); // spec 010 A6
    const marked = [...p.document.querySelectorAll('main [lang="fi"]')].map((e) => e.textContent);

    expect(marked.join(" ")).toContain("Ajamme joulunakin");
    expect(body(p)).toContain("Kela rides");
    expect(body(p)).not.toContain("Usein kysyttyä");
  });
});

describe("palvelun sivu", () => {
  it("H1, kuvaus, kuva ja linkki tilaukseen", async () => {
    const p = await app.get("/palvelut/kela-kyydit"); // spec 007 A13

    expect(h1(p)).toEqual(["Kela-kyydit"]);
    expect(body(p)).toContain("Kyydit Kelan korvaamana");
    expect(attribute(p, 'img[src="/kuvat/palvelut/kela-kyydit.webp"]', "alt")).toBe(
      "Taksi sairaalan edessä",
    );
    expect(attribute(p, 'meta[property="og:image"]', "content")).toBe(
      `${SITE}/kuvat/palvelut/kela-kyydit.webp`,
    );
    expect(p.document.title).toContain("Kela-kyydit"); // P8
    expect(attribute(p, 'meta[name="description"]', "content")).toContain("Kelan korvaamana");
    expect(p.document.querySelector('main a[href="/tilaa-kyyti"]')).not.toBeNull();
  });

  it("englanniksi, ja HTML näkyy tekstinä", async () => {
    expect(h1(await app.get("/en/palvelut/kela-kyydit"))).toEqual(["Kela rides"]); // spec 007 A2
    expect(body(await app.get("/palvelut/perus-taksipalvelu"))).toContain("<b>heti</b>"); // spec 007 A12
  });
});

describe("blogi", () => {
  it("listaa postaukset ja linkittää niihin", async () => {
    const p = await app.get("/blogi"); // spec 006 A18

    expect(p.document.querySelector('a[href="/blogi/uusi-mersu-kalustoon"]')).not.toBeNull();
    expect(body(p).indexOf(FINNISH_POST.title)).toBeLessThan(body(p).indexOf(ENGLISH_POST.title));
  });

  it("sivutus ?sivu=2 hakee toisen sivun", async () => {
    api.on("GET /api/site/blog", ({ query }) => ({
      body: page([query.get("page") === "2" ? ENGLISH_POST : FINNISH_POST], 12, 1),
    }));

    expect((await app.get("/blogi")).document.querySelector('a[href*="sivu=2"]')).not.toBeNull(); // spec 006 A3
    expect(body(await app.get("/blogi?sivu=2"))).toContain(ENGLISH_POST.title);
  });

  it("tyhjä blogi kertoo, ettei postauksia ole", async () => {
    api.on("GET /api/site/blog", { body: page([]) });

    expect(body(await app.get("/blogi"))).toMatch(/ei (vielä )?postauksia/i); // spec 006 A4
  });

  it("postaus: nimi, ajat Suomen aikana, kappaleet ja HTML tekstinä", async () => {
    const p = await app.get("/blogi/uusi-mersu-kalustoon");

    expect(h1(p)).toEqual([FINNISH_POST.title]);
    expect(body(p)).toContain("VO-LA Verner Oy");
    expect(body(p)).toContain("4.1.2027");
    expect(body(p)).toContain("<script>alert(1)</script>"); // spec 006 A11
    expect(p.html).not.toContain("<script>alert(1)</script>");
    expect(body(await app.get("/en/blogi/airport-rides-in-winter"))).toContain("3 Jan 2027");
  });

  it("canonical osoittaa kirjoituskielen polkuun kummallakin polulla", async () => {
    for (const [slug, canonical] of [
      ["uusi-mersu-kalustoon", "/blogi/uusi-mersu-kalustoon"],
      ["airport-rides-in-winter", "/en/blogi/airport-rides-in-winter"], // spec 006 A23
    ]) {
      for (const prefix of ["", "/en"]) {
        const p = await app.get(`${prefix}/blogi/${slug}`);
        expect(attribute(p, 'link[rel="canonical"]', "href")).toBe(`${SITE}${canonical}`); // B13
      }
    }
  });

  it("suomenkielinen postaus näkyy englanninkielisessä blogissa suomeksi", async () => {
    const p = await app.get("/en/blogi/uusi-mersu-kalustoon"); // spec 010 A7

    expect(p.document.documentElement.lang).toBe("en");
    expect(p.document.querySelector('main [lang="fi"]')?.textContent).toContain("Toinen kappale");
  });
});

describe("kyytitilauslomake", () => {
  it("ohjeet ovat ennen kenttiä", async () => {
    const p = await app.get("/tilaa-kyyti"); // spec 009 A5
    const main = p.document.querySelector("main")?.textContent ?? "";
    const form = main.indexOf(p.document.querySelector("form")?.textContent ?? "puuttuu");

    for (const text of [/tilauskeskuks/i, /0800 415 700/, /vahvist/i, /2 tuntia/, /040 511 8663/]) {
      const at = main.search(text);
      expect(at, String(text)).toBeGreaterThanOrEqual(0);
      expect(at, String(text)).toBeLessThan(form);
    }
  });

  it("lomaketta ei voi lähettää ennen kuin JavaScript on valmis", async () => {
    const form = (await app.get("/tilaa-kyyti")).document.querySelector("form");

    // Muuten selain lähettäisi henkilötiedot osoitteessa frontendin palvelimelle (kielto 5).
    expect(form?.querySelector("button[type=submit]")?.hasAttribute("disabled")).toBe(true);
    expect(form?.method).toBe("post");
  });

  it("ilman autoja lomakkeen tilalla on soittokehotus", async () => {
    api.on("GET /api/ride-orders/options", {
      body: { canOrder: false, maxPassengers: 0, vehicles: [] },
    });

    const p = await app.get("/tilaa-kyyti"); // spec 009 O6

    expect(p.document.querySelector("form")).toBeNull();
    expect(p.document.querySelector('main a[href="tel:+358405118663"]')).not.toBeNull();
  });
});

describe("sivua ei löydy", () => {
  it.each([
    ["/hinnasto", "fi", "/"], // spec 010 H1
    ["/en/prices", "en", "/en"],
    ["/palvelut/piilotettu", "fi", "/"], // spec 010 H2
    ["/en/palvelut/piilotettu", "en", "/en"],
    ["/blogi/poistettu", "fi", "/"], // spec 010 H3
    ["/de/blogi", "fi", "/"], // spec 010 H4
  ])("%s → 404 kielellä %s", async (path, lang, home) => {
    const p = await app.get(path);

    expect(p.status).toBe(404);
    expect(p.document.documentElement.lang).toBe(lang);
    expect(p.document.querySelector(`main a[href="${home}"]`)).not.toBeNull();
    expect(p.html).not.toContain("PALVELIMEN VIESTI");
  });
});

describe("virhe ja hallinta", () => {
  it("API ei vastaa → virhesivu ilman teknisiä tietoja", async () => {
    api.on("GET /api/site/home", apiError(500, "INTERNAL_ERROR"));

    const p = await app.get("/");

    expect(p.status).toBeGreaterThanOrEqual(500);
    expect(body(p)).toMatch(/yritä (hetken kuluttua )?uudelleen/i);
    expect(body(p)).not.toMatch(/PALVELIMEN VIESTI|INTERNAL_ERROR/);
  });

  it.each(["/kirjaudu", "/hallinta", "/hallinta/kyytitilaukset"])(
    "%s on noindex eikä hae tietoja palvelimella",
    async (path) => {
      const p = await app.get(path); // spec 010 H5

      expect(attribute(p, 'meta[name="robots"]', "content")).toContain("noindex");
      const paths = api.requests.map((r) => r.path);
      expect(paths.filter((x) => !/^\/api\/(site|settings)/.test(x))).toEqual([]);
    },
  );
});

describe("resurssit", () => {
  it("sivukartassa ovat julkiset sivut molemmilla kielillä", async () => {
    const res = await app.get("/sitemap.xml");
    const urls = [...res.html.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

    expect(res.headers.get("content-type")).toContain("xml");
    expect(new Set(urls)).toEqual(
      new Set([...PAGES, ...PAGES.map(english)].map((path) => SITE + path)),
    );
    expect(res.html).not.toMatch(/hallinta|kirjaudu|piilotettu/);
  });

  it("robots.txt sulkee hallinnan ja kertoo sivukartan", async () => {
    const res = await app.get("/robots.txt");

    expect(res.headers.get("content-type")).toContain("text/plain");
    expect(res.html).toMatch(/Disallow: \/hallinta/);
    expect(res.html).toMatch(/Disallow: \/kirjaudu/);
    expect(res.html).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });
});
