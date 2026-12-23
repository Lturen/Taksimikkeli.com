import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApiClient, ARTO, MATTI, MIKKO, UNKNOWN_ID } from "./apiClient.js";
import { createTestApp, type TestApp } from "./testApp.js";

/**
 * Speksi 008 – Ilmoitukset, HTTP:n yli oikeaa testikantaa vasten (A83).
 * Reitit: rajapinta.md, /api/announcements ja GET /api/site/home.
 * Frontendissä testataan A9:n puuttuva osio ja A11:n näyttäminen tekstinä.
 */

const mon = (time: string): string => `2027-01-04T${time}:00+02:00`;
const TUE = "2027-01-05T08:00:00+02:00";
const WED = "2027-01-06T08:00:00+02:00";

let t: TestApp;
let api: ApiClient;

const body = (overrides: object = {}) => ({
  title: { fi: "Joulu" },
  content: { fi: "Ajamme jouluna" },
  ...overrides,
});
const create = (overrides: object = {}, as: string | null = MIKKO) =>
  api.call(as, "post", "/api/announcements", body(overrides));
const update = (id: string, overrides: object = {}, as: string | null = MIKKO) =>
  api.call(
    as,
    "put",
    `/api/announcements/${id}`,
    body({ visibleFrom: mon("12:00"), ...overrides }),
  );
const remove = (id: string, as: string | null = MIKKO) =>
  api.call(as, "delete", `/api/announcements/${id}`);
const add = async (overrides: object = {}): Promise<string> =>
  (await api.ok(MIKKO, "post", "/api/announcements", body(overrides))).id;

const list = () => api.ok(MIKKO, "get", "/api/announcements");
const home = async (lang = "fi") =>
  (await api.ok(null, "get", `/api/site/home?lang=${lang}`)).announcements;
const homeTitles = async (): Promise<string[]> =>
  (await home()).map((a: { title: { text: string } }) => a.title.text);

function expectRejected(
  res: { status: number; body: { code: string } },
  status: number,
  code: string,
) {
  expect({ status: res.status, code: res.body.code }).toEqual({ status, code });
}

beforeAll(() => {
  t = createTestApp({ now: mon("12:00") });
  api = new ApiClient(t);
});

beforeEach(async () => {
  await t.resetDatabase();
  t.clock.set(mon("12:00"));
  await api.seedStaff();
});

afterAll(async () => {
  await t.close();
});

describe("spec 008 – onnistuneet tilanteet", () => {
  it("A1: ilmoitus heti näkyviin, ilman päivämäärää", async () => {
    const res = await create(); // spec 008 A1

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      visibleFrom: mon("12:00"),
      status: "Active",
      authorName: "Mikko Muttilainen",
      createdAt: mon("12:00"),
    });
    expect(res.body.visibleUntil ?? null).toBeNull();
    expect(await home()).toEqual([
      { title: { text: "Joulu", lang: "fi" }, content: { text: "Ajamme jouluna", lang: "fi" } },
    ]); // spec 008 O7, O9
  });

  it("A2 ja H8: ajastettu ilmoitus näkyy vain voimassaolonsa ajan", async () => {
    await add({ visibleFrom: TUE, visibleUntil: WED });

    for (const [now, count] of [
      ["2027-01-05T07:59:00+02:00", 0],
      [TUE, 1],
      ["2027-01-06T07:59:00+02:00", 1],
      [WED, 0],
    ] as const) {
      t.clock.set(now);
      expect(await home()).toHaveLength(count); // spec 008 A2, H8
    }
  });

  it("A3: viisi uusinta", async () => {
    for (const hour of [6, 7, 8, 9, 10, 11]) {
      const time = `${String(hour).padStart(2, "0")}:00`;
      await add({ title: { fi: time }, visibleFrom: mon(time) });
    }

    expect(await homeTitles()).toEqual(["11:00", "10:00", "09:00", "08:00", "07:00"]); // spec 008 A3
  });

  it("A4: puuttuva englanninkielinen teksti näkyy suomeksi", async () => {
    await add({ title: { fi: "Joulu", en: "Christmas" } });

    expect(await home("en")).toEqual([
      {
        title: { text: "Christmas", lang: "en" },
        content: { text: "Ajamme jouluna", lang: "fi" },
      },
    ]); // spec 008 A4
  });

  it("A5: muokkaus säilyttää kirjoittajan ja luontiajan", async () => {
    const id = await add();
    t.clock.set(mon("13:00"));

    const res = await update(id, { content: { fi: "Korjattu" } }, ARTO); // spec 008 A5

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      authorName: "Mikko Muttilainen",
      createdAt: mon("12:00"),
      editedAt: mon("13:00"),
    });
    expect((await home())[0].content.text).toBe("Korjattu");
  });

  it("A6: vanhentunut palaa, kun päättymisaikaa siirretään", async () => {
    const id = await add({ visibleFrom: mon("08:00"), visibleUntil: mon("11:00") });
    expect(await home()).toEqual([]);

    await update(id, { visibleFrom: mon("08:00"), visibleUntil: TUE }); // spec 008 A6

    expect(await home()).toHaveLength(1);
  });

  it("A7: poisto", async () => {
    const id = await add();

    expect((await remove(id)).status).toBe(204); // spec 008 A7
    expect(await home()).toEqual([]);
    expect(await list()).toEqual([]);
  });

  it("A8: hallintalista tiloineen", async () => {
    await add({ title: { fi: "Vanha" }, visibleFrom: mon("08:00"), visibleUntil: mon("09:00") });
    await add({ title: { fi: "Tuleva" }, visibleFrom: TUE });
    await add({ title: { fi: "Nyt" } });

    const rows = (await list()).map((a: { title: { fi: string }; status: string }) => [
      a.title.fi,
      a.status,
    ]);
    expect(rows).toEqual([
      ["Tuleva", "Upcoming"],
      ["Nyt", "Active"],
      ["Vanha", "Expired"],
    ]); // spec 008 A8
  });

  it("A9: ei ilmoituksia", async () => {
    expect(await home()).toEqual([]); // spec 008 A9
  });

  it("A10 ja A11: raja-arvot ja HTML", async () => {
    const long = await create({
      title: { fi: "a".repeat(100), en: "a" },
      content: { fi: "a", en: "a".repeat(2000) },
    }); // spec 008 A10
    expect(long.status).toBe(201);

    const html = await create({ content: { fi: "<b>Suljettu</b>" } }); // spec 008 A11
    expect(html.body.content.fi).toBe("<b>Suljettu</b>");
  });
});

describe("spec 008 – hylkäykset", () => {
  it.each([
    ["H1: työntekijä", MATTI, 403, "FORBIDDEN"],
    ["H2: kirjautumaton", null, 401, "AUTH_REQUIRED"],
  ] as const)("%s", async (_who, as, status, code) => {
    const id = await add();

    for (const res of [
      await api.call(as, "get", "/api/announcements"),
      await create({}, as),
      await update(id, {}, as),
      await remove(id, as),
    ]) {
      expectRejected(res, status, code); // spec 008 H1, H2
    }
    expect(await list()).toHaveLength(1);
  });

  it.each([
    [{ title: { en: "Christmas" } }, "title"],
    [{ title: { fi: "  " } }, "title"],
    [{ content: { fi: "", en: "Text" } }, "content"],
  ])("H3: suomenkielinen puuttuu (tapaus %#)", async (overrides, field) => {
    const res = await create(overrides); // spec 008 H3

    expectRejected(res, 422, "FINNISH_TEXT_REQUIRED");
    expect(res.body.details.field).toBe(field);
  });

  it.each([
    { title: { fi: "a".repeat(101) } },
    { title: { fi: "a", en: "a".repeat(101) } },
    { content: { fi: "a".repeat(2001) } },
    { content: { fi: "a", en: "a".repeat(2001) } },
  ])("H4: liian pitkä teksti (tapaus %#)", async (overrides) => {
    expectRejected(await create(overrides), 422, "FIELD_INVALID"); // spec 008 H4
  });

  it("H5: päättyy alkaessaan tai sitä ennen", async () => {
    const id = await add();

    for (const visibleUntil of [TUE, mon("12:00")]) {
      const range = { visibleFrom: TUE, visibleUntil };
      expectRejected(await create(range), 422, "INVALID_TIME_RANGE"); // spec 008 H5
      expectRejected(await update(id, range), 422, "INVALID_TIME_RANGE");
    }
  });

  it("H6: pyynnön kirjoittaja ja luontiaika ohitetaan", async () => {
    const res = await create({
      authorId: await api.idOf(ARTO),
      createdAt: "2020-01-01T00:00:00+02:00",
    }); // spec 008 H6

    expect(res.body).toMatchObject({ authorName: "Mikko Muttilainen", createdAt: mon("12:00") });
  });

  it.each([UNKNOWN_ID, "abc"])("H7: ilmoitusta %s ei ole", async (id) => {
    expectRejected(await update(id), 404, "ANNOUNCEMENT_NOT_FOUND"); // spec 008 H7
    expectRejected(await remove(id), 404, "ANNOUNCEMENT_NOT_FOUND");
  });
});
