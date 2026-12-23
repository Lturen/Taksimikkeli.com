import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApiClient, ARTO, MATTI, MIKKO, UNKNOWN_ID, type ImagePart } from "./apiClient.js";
import { brokenJpeg, gif, jpeg, jpegOfSize, MB, phonePortrait, png } from "./images.js";
import { createTestApp, type TestApp } from "./testApp.js";

/**
 * Speksi 007 – Palvelut, HTTP:n yli oikeaa testikantaa vasten (A83).
 * Reitit: rajapinta.md, /api/services ja /api/site/services.
 * Frontendissä testataan A10:n teksti, A12:n näyttäminen tekstinä, A13:n H1 ja A14.
 */

const NOW = "2027-01-04T12:00:00+02:00";

let t: TestApp;
let api: ApiClient;

const data = (fi: string, overrides: object = {}) => ({
  title: { fi },
  description: { fi: `${fi} edullisesti` },
  visible: true,
  ...overrides,
});
const create = (
  fi: string,
  overrides: object = {},
  images: ImagePart[] = [],
  as: string | null = MIKKO,
) => api.form(as, "post", "/api/services", data(fi, overrides), images);
const update = (
  id: string,
  fi: string,
  overrides: object = {},
  images: ImagePart[] = [],
  as: string | null = MIKKO,
) => api.form(as, "put", `/api/services/${id}`, data(fi, overrides), images);
const add = async (fi: string, overrides: object = {}, images: ImagePart[] = []): Promise<string> =>
  (await api.okForm(MIKKO, "post", "/api/services", data(fi, overrides), images)).id;
const remove = (id: string, as: string | null = MIKKO) =>
  api.call(as, "delete", `/api/services/${id}`);
const reorder = (serviceIds: string[], as: string | null = MIKKO) =>
  api.call(as, "put", "/api/services/order", { serviceIds });

const list = () => api.ok(MIKKO, "get", "/api/services");
const site = (lang = "fi") => api.ok(null, "get", `/api/site/services?lang=${lang}`);
const page = (slug: string, lang = "fi") =>
  api.call(null, "get", `/api/site/services/${slug}?lang=${lang}`);
const slugs = (services: { slug: string }[]) => services.map((s) => s.slug);

function expectRejected(
  res: { status: number; body: { code: string } },
  status: number,
  code: string,
) {
  expect({ status: res.status, code: res.body.code }).toEqual({ status, code });
}

beforeAll(() => {
  t = createTestApp({ now: NOW });
  api = new ApiClient(t);
});

beforeEach(async () => {
  await t.resetDatabase();
  await t.resetUploads();
  t.clock.set(NOW);
  await api.seedStaff();
});

afterAll(async () => {
  await t.close();
});

describe("spec 007 – onnistuneet tilanteet", () => {
  it("A1: uusi palvelu tulee viimeiseksi ja näkyviin", async () => {
    await add("Perus taksipalvelu");
    await add("Kela-kyydit");

    const res = await create("Lentokenttäkyydit"); // spec 007 A1

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      slug: "lentokenttakyydit",
      title: { fi: "Lentokenttäkyydit" },
      visible: true,
      position: 3,
      createdAt: NOW,
    });
    expect(slugs(await site())).toEqual(["perus-taksipalvelu", "kela-kyydit", "lentokenttakyydit"]);
  });

  it("A2 ja A3: tekstit kielellä, puuttuva suomeksi", async () => {
    await add("Lentokenttäkyydit", {
      title: { fi: "Lentokenttäkyydit", en: "Airport rides" },
      description: { fi: "Kuvaus", en: "  " },
    });

    expect((await page("lentokenttakyydit", "en")).body).toMatchObject({
      title: { text: "Airport rides", lang: "en" },
      description: { text: "Kuvaus", lang: "fi" },
      updatedAt: NOW,
    }); // spec 007 A2, A3, O8
    expect((await page("lentokenttakyydit")).body.title).toEqual({
      text: "Lentokenttäkyydit",
      lang: "fi",
    });
  });

  it("A4 ja A18: kuva nimetään palvelun mukaan ilman piilotietoja", async () => {
    const res = await create("Kela-kyydit", { imageAlt: { fi: "Taksi", en: "Taxi" } }, [
      { bytes: await phonePortrait(), fileName: "DSC00123.png" },
    ]); // spec 007 A4, A18

    expect(res.body.image).toMatchObject({
      url: "/kuvat/palvelut/kela-kyydit.webp",
      alt: { fi: "Taksi", en: "Taxi" },
    });
    const meta = await sharp(await t.readUpload("palvelut/kela-kyydit.webp")).metadata();
    expect(meta).toMatchObject({ format: "webp", width: 20, height: 40 });
    expect(meta.exif).toBeUndefined();
    expect((await page("kela-kyydit", "en")).body.image.alt).toEqual({ text: "Taxi", lang: "en" });
  });

  it("A5 ja A19: vaihdettu kuva saa numeron pysyvästä tunnuksesta, poisto tyhjentää levyn", async () => {
    const id = await add("Kela-kyydit", {}, [{ bytes: await png() }]);

    const changed = await update(id, "Kela-taksi Mikkeli", {}, [{ bytes: await jpeg() }]); // spec 007 A19
    expect(changed.body).toMatchObject({
      slug: "kela-kyydit",
      image: { url: "/kuvat/palvelut/kela-kyydit-2.webp" },
    });
    expect(await t.uploadedFiles()).toEqual(["palvelut/kela-kyydit-2.webp"]);

    await update(id, "Kela-taksi Mikkeli", { removeImage: true }); // spec 007 A5
    expect(await t.uploadedFiles()).toEqual([]);
  });

  it("A6: piilotettu palaa omalle paikalleen", async () => {
    await add("A");
    const id = await add("Joulukyydit");
    await add("C");

    await update(id, "Joulukyydit", { visible: false }); // spec 007 A6
    expect(slugs(await site())).toEqual(["a", "c"]);
    expect(slugs(await list())).toEqual(["a", "joulukyydit", "c"]);

    await update(id, "Joulukyydit");
    expect(slugs(await site())).toEqual(["a", "joulukyydit", "c"]);
  });

  it("A7: järjestyksen muuttaminen", async () => {
    const [a, b, c] = [await add("A"), await add("B"), await add("C")];

    const res = await reorder([c, a, b]); // spec 007 A7

    expect(res.status).toBe(200);
    expect(slugs(res.body)).toEqual(["c", "a", "b"]);
    expect(res.body.map((s: { position: number }) => s.position)).toEqual([1, 2, 3]);
    expect(slugs(await site())).toEqual(["c", "a", "b"]);
  });

  it("A8 ja A15: oma otsikko ei estä, eikä osoite muutu", async () => {
    const id = await add("Lentokenttäkyydit");
    t.clock.set("2027-01-05T12:00:00+02:00");

    const same = await update(id, "Lentokenttäkyydit", { description: { fi: "Uusi" } }); // spec 007 A8
    const renamed = await update(id, "Kyydit lentokentälle"); // spec 007 A15

    expect([same.status, renamed.status]).toEqual([200, 200]);
    expect(renamed.body).toMatchObject({
      slug: "lentokenttakyydit",
      title: { fi: "Kyydit lentokentälle" },
      editedAt: "2027-01-05T12:00:00+02:00",
    });
  });

  it("A9: poisto", async () => {
    await add("A");
    const id = await add("B", {}, [{ bytes: await jpeg() }]);
    await add("C");

    expect((await remove(id)).status).toBe(204); // spec 007 A9
    expect(slugs(await site())).toEqual(["a", "c"]);
    expect(slugs(await list())).toEqual(["a", "c"]);
    expect(await t.uploadedFiles()).toEqual([]);
  });

  it("A10: ei palveluita", async () => {
    expect(await site()).toEqual([]); // spec 007 A10
  });

  it("A11: raja-arvot", async () => {
    const res = await create("a", { description: { fi: "a", en: "b".repeat(2000) } }); // spec 007 A11
    const long = await create("b".repeat(100), {
      title: { fi: "b".repeat(100), en: "c" },
      description: { fi: "b".repeat(2000) },
    });

    expect([res.status, long.status]).toEqual([201, 201]);
  });

  it("A12: HTML palautetaan sellaisenaan", async () => {
    await add("A", { description: { fi: "<b>Edullinen</b>" } }); // spec 007 A12

    expect((await page("a")).body.description.text).toBe("<b>Edullinen</b>");
  });

  it("A16: sama osoitetunnus saa numeron", async () => {
    await add("Kela-kyydit");

    expect((await create("Kela kyydit")).body.slug).toBe("kela-kyydit-2"); // spec 007 A16
  });

  it("A17: seed luo kuusi piilotettua palvelua kerran", async () => {
    await t.seedServices();
    await t.seedServices(); // spec 007 A17

    const services = await list();
    expect(slugs(services)).toEqual([
      "perus-taksipalvelu",
      "kela-kyydit",
      "ennakkovaraukset",
      "pitkat-matkat",
      "yritysasiakkaat",
      "perhekuljetukset",
    ]);
    expect(services.every((s: { visible: boolean }) => !s.visible)).toBe(true);
    expect(services[1].description.fi).toMatch(/0800 415 700/);
    expect(services[1].description.fi).toMatch(/12944/);
    expect(await site()).toEqual([]);
  });
});

describe("spec 007 – hylkäykset", () => {
  it.each([
    ["H1: työntekijä", MATTI, 403, "FORBIDDEN"],
    ["H2: kirjautumaton", null, 401, "AUTH_REQUIRED"],
  ] as const)("%s", async (_who, as, status, code) => {
    const id = await add("A");

    for (const res of [
      await api.call(as, "get", "/api/services"),
      await create("B", {}, [], as),
      await update(id, "B", {}, [], as),
      await reorder([id], as),
      await remove(id, as),
    ]) {
      expectRejected(res, status, code); // spec 007 H1, H2
    }
    expect(slugs(await list())).toEqual(["a"]);
  });

  it.each([
    [{ title: { en: "Rides" } }, "title"], // spec 007 H3
    [{ title: { fi: " ", en: "Rides" } }, "title"],
    [{ description: { en: "Text" } }, "description"],
  ])("H3: suomenkielinen puuttuu (tapaus %#)", async (overrides, field) => {
    const res = await create("A", overrides);

    expectRejected(res, 422, "FINNISH_TEXT_REQUIRED");
    expect(res.body.details.field).toBe(field);
  });

  it.each([
    [{ title: { fi: "a".repeat(101) } }, "title"], // spec 007 H4
    [{ title: { fi: "A", en: "a".repeat(101) } }, "title"],
    [{ description: { fi: "a".repeat(2001) } }, "description"],
    [{ description: { fi: "A", en: "a".repeat(2001) } }, "description"],
  ])("H4: liian pitkä teksti (tapaus %#)", async (overrides, field) => {
    const res = await create("A", overrides);

    expectRejected(res, 422, "FIELD_INVALID");
    expect(res.body.details).toMatchObject({ field, reason: "tooLong" });
  });

  it("H5: samanniminen palvelu, vaikka piilotettu", async () => {
    await add("Lentokenttäkyydit", { visible: false });
    const id = await add("Muu");

    expectRejected(await create("lentokenttäkyydit"), 409, "SERVICE_TITLE_TAKEN"); // spec 007 H5
    expectRejected(await update(id, "LENTOKENTTÄKYYDIT"), 409, "SERVICE_TITLE_TAKEN");
  });

  it("H6: sama otsikko kahdessa samanaikaisessa lisäyksessä", async () => {
    const image = [{ bytes: await jpeg() }];
    const responses = await Promise.all([
      create("Kela-kyydit", {}, image),
      create("Kela-kyydit", {}, image, ARTO),
    ]); // spec 007 H6, P4

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(responses.find((r) => r.status === 409)?.body.code).toBe("SERVICE_TITLE_TAKEN");
    expect(await list()).toHaveLength(1);
    expect(await t.uploadedFiles()).toHaveLength(1);
  });

  it("H7: liian suuri kuva tai väärä tyyppi", async () => {
    expectRejected(
      await create("A", {}, [{ bytes: await jpegOfSize(15 * MB + 1) }]),
      422,
      "IMAGE_TOO_LARGE",
    ); // spec 007 H7
    expectRejected(await create("A", {}, [{ bytes: await gif() }]), 422, "IMAGE_TYPE_NOT_ALLOWED");
    expect(await list()).toEqual([]);
  });

  it("H8: kuvan käsittely tai tallennus epäonnistuu", async () => {
    expectRejected(await create("A", {}, [{ bytes: await brokenJpeg() }]), 422, "IMAGE_UNREADABLE"); // spec 007 H8
    await t.breakUploads();
    expectRejected(await create("A", {}, [{ bytes: await jpeg() }]), 500, "IMAGE_SAVE_FAILED");
    expect(await list()).toEqual([]);
  });

  it.each([UNKNOWN_ID, "abc"])("H9: palvelua %s ei ole", async (id) => {
    expectRejected(await update(id, "A"), 404, "SERVICE_NOT_FOUND"); // spec 007 H9
    expectRejected(await remove(id), 404, "SERVICE_NOT_FOUND");
  });

  it("H9: järjestyksestä puuttuva, ylimääräinen tai toistuva tunniste", async () => {
    const [a, b] = [await add("A"), await add("B")];

    for (const ids of [[a], [a, b, UNKNOWN_ID], [a, a]]) {
      const res = await reorder(ids); // rajapinta.md, Muuta järjestystä
      expectRejected(res, 422, "FIELD_INVALID");
      expect(res.body.details.field).toBe("serviceIds");
    }
    expect(slugs(await list())).toEqual(["a", "b"]);
  });

  it("H10: piilotettu palvelu ei näy sivustolla", async () => {
    await add("Joulukyydit", { visible: false });

    const res = await page("joulukyydit"); // spec 007 H10, 010 H2

    expectRejected(res, 404, "SERVICE_NOT_FOUND");
    expect(JSON.stringify(res.body)).not.toContain("edullisesti");
    expect(await site()).toEqual([]);
  });

  it("tuntematon kieli → 400 INVALID_REQUEST", async () => {
    expectRejected(
      await api.call(null, "get", "/api/site/services?lang=de"),
      400,
      "INVALID_REQUEST",
    );
  });
});
