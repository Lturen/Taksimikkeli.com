import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApiClient, LIISA, MATTI, MIKKO, UNKNOWN_ID, type Method } from "./apiClient.js";
import { createTestApp, type TestApp } from "./testApp.js";

/**
 * Speksi 011 – Muistiinpanot, HTTP:n yli oikeaa testikantaa vasten (A83).
 * Reitit: rajapinta.md, /api/notes. Näkyvyys myös reiteillä /api/vehicles ja /api/calendar.
 * O1 (iso tekstilaatikko) testataan frontendissä.
 */

const mon = (time: string): string => `2027-01-04T${time}:00+02:00`;
const tue = (time: string): string => `2027-01-05T${time}:00+02:00`;

let t: TestApp;
let api: ApiClient;
let mercedes: string;
let caddy: string;
let shiftId: string;

const post = (body: object, as: string | null = MATTI) => api.call(as, "post", "/api/notes", body);
const put = (id: string, body: object, as: string | null = MATTI) =>
  api.call(as, "put", `/api/notes/${id}`, body);
const remove = (id: string, as: string | null = MATTI) =>
  api.call(as, "delete", `/api/notes/${id}`);

async function add(body: object = {}, as = MATTI): Promise<string> {
  return (await api.ok(as, "post", "/api/notes", { content: "Kahvinkeitin rikki", ...body })).id;
}

async function notes(query = "", as = LIISA) {
  return (await api.ok(as, "get", `/api/notes${query}`)).items;
}

const contents = (items: { content: string }[]) => items.map((n) => n.content);

async function vehicleNotes(id: string): Promise<string[]> {
  const vehicles: { id: string; notes: { content: string }[] }[] = await api.ok(
    LIISA,
    "get",
    "/api/vehicles",
  );
  return contents(vehicles.find((v) => v.id === id)?.notes ?? []);
}

async function calendar() {
  return api.ok(LIISA, "get", "/api/calendar?from=2027-01-04&to=2027-01-07");
}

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
  const vehicle = async (name: string, registrationNumber: string, taxiNumber: string) =>
    (
      await api.okForm(MIKKO, "post", "/api/vehicles", {
        name,
        registrationNumber,
        taxiNumber,
        seats: 4,
      })
    ).id;
  mercedes = await vehicle("Mercedes-Benz E", "ABC-123", "12944");
  caddy = await vehicle("Volkswagen Caddy Maxi", "XYZ-1", "13001");
  const shift = await api.ok(MIKKO, "post", "/api/shifts", {
    driverId: await api.idOf(MATTI),
    vehicleId: mercedes,
    startsAt: tue("08:00"),
    endsAt: tue("16:00"),
  });
  shiftId = shift.id;
});

afterAll(async () => {
  await t.close();
});

describe("spec 011 – onnistuneet tilanteet", () => {
  it("A1: muistiinpano ilman liitosta", async () => {
    const res = await post({ content: "  Kahvinkeitin rikki\n" }); // spec 011 A1, O2

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      content: "Kahvinkeitin rikki",
      authorName: "Matti Virtanen",
      createdAt: mon("12:00"),
      canEdit: true,
      canDelete: true,
    });
    expect(res.body.editedAt ?? null).toBeNull();
    expect(contents(await notes())).toEqual(["Kahvinkeitin rikki"]);
  });

  it("A2: autoon liitetty näkyy sivulla ja autolistalla", async () => {
    await add({ content: "Vasen takarengas pehmeä", vehicleId: mercedes }); // spec 011 A2

    expect(await notes()).toMatchObject([
      { vehicle: { id: mercedes, name: "Mercedes-Benz E", isDeleted: false } },
    ]);
    expect(await vehicleNotes(mercedes)).toEqual(["Vasen takarengas pehmeä"]);
    expect(await vehicleNotes(caddy)).toEqual([]);
  });

  it("A3: vuoroon liitetty näkyy kalenterin vuorossa", async () => {
    await add({ content: "Hae avaimet toimistolta", shiftId }, MIKKO); // spec 011 A3

    expect(contents((await calendar()).shifts[0].notes)).toEqual(["Hae avaimet toimistolta"]);
    expect(await notes()).toMatchObject([
      {
        shift: {
          id: shiftId,
          startsAt: tue("08:00"),
          endsAt: tue("16:00"),
          driverName: "Matti Virtanen",
        },
      },
    ]);
  });

  it("A4: päivään liitetty näkyy kalenterin päivällä", async () => {
    await add({ content: "Hallituskatu suljettu", date: "2027-01-06" }); // spec 011 A4

    expect((await calendar()).dayNotes).toMatchObject([
      { date: "2027-01-06", notes: [{ content: "Hallituskatu suljettu", date: "2027-01-06" }] },
    ]);
  });

  it("A5: usea liitos näkyy kaikkialla, sivulla kerran", async () => {
    await add({ content: "Caddy ajossa", vehicleId: caddy, shiftId, date: "2027-01-05" }); // spec 011 A5

    const body = await calendar();
    expect(await vehicleNotes(caddy)).toEqual(["Caddy ajossa"]);
    expect(contents(body.shifts[0].notes)).toEqual(["Caddy ajossa"]);
    expect(contents(body.dayNotes[0].notes)).toEqual(["Caddy ajossa"]);
    expect(await notes()).toHaveLength(1);
  });

  it("A6: kaikki kirjautuneet näkevät muistiinpanon ja kirjoittajan", async () => {
    await add();

    for (const [as, canDelete] of [
      [LIISA, false],
      [MIKKO, true],
    ] as const) {
      expect(await notes("", as)).toMatchObject([
        { authorName: "Matti Virtanen", createdAt: mon("12:00"), canEdit: false, canDelete },
      ]); // spec 011 A6, M4
    }
  });

  it("A7: kirjoittaja muokkaa sisältöä ja liitoksia", async () => {
    const id = await add({ vehicleId: mercedes });
    t.clock.set(mon("13:00"));

    const res = await put(id, { content: "Kahvinkeitin korjattu", date: "2027-01-05" }); // spec 011 A7

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      content: "Kahvinkeitin korjattu",
      authorName: "Matti Virtanen",
      createdAt: mon("12:00"),
      editedAt: mon("13:00"),
      date: "2027-01-05",
    });
    expect(await vehicleNotes(mercedes)).toEqual([]);
  });

  it.each([
    ["A8: kirjoittaja", MATTI],
    ["A9: SuperAdmin", MIKKO],
  ])("%s poistaa muistiinpanon kaikkialta", async (_who, as) => {
    const id = await add({ vehicleId: mercedes, shiftId, date: "2027-01-05" });

    const res = await remove(id, as); // spec 011 A8, A9

    expect(res.status).toBe(204);
    expect(await notes()).toEqual([]);
    expect(await vehicleNotes(mercedes)).toEqual([]);
    const body = await calendar();
    expect(body.shifts[0].notes).toEqual([]);
    expect(body.dayNotes).toEqual([]);
  });

  it("A10: vuoron poisto säilyttää muistiinpanon ja sen muut liitokset", async () => {
    await add({ shiftId, vehicleId: caddy, date: "2027-01-05" });

    await api.ok(MIKKO, "delete", `/api/shifts/${shiftId}`); // spec 011 A10, M7

    const [note] = await notes();
    expect(note.shift ?? null).toBeNull();
    expect(note).toMatchObject({ vehicle: { id: caddy }, date: "2027-01-05" });
  });

  it("A11: poistetun auton nimi näkyy muistiinpanossa", async () => {
    await add({ vehicleId: caddy });

    await api.ok(MIKKO, "delete", `/api/vehicles/${caddy}`); // spec 011 A11, M7

    expect(await notes()).toMatchObject([
      { vehicle: { name: "Volkswagen Caddy Maxi", isDeleted: true } },
    ]);
  });

  it("A12: poistetun käyttäjän muistiinpano näkyy hänen nimellään", async () => {
    await add();

    await api.ok(MIKKO, "delete", `/api/users/${await api.idOf(MATTI)}`); // spec 011 A12

    expect(await notes()).toMatchObject([{ authorName: "Matti Virtanen" }]);
  });

  it.each([1, 2500])("A13: %i merkin sisältö", async (length) => {
    expect((await post({ content: "a".repeat(length) })).status).toBe(201); // spec 011 A13
  });

  it("A14: HTML ja rivinvaihdot palautetaan sellaisenaan", async () => {
    const content = "<b>Tärkeä</b>\ntoinen rivi";
    await add({ content }); // spec 011 A14

    expect(contents(await notes())).toEqual([content]);
  });

  it("A15: 20 uusinta sivulla, ja rajaus autolla", async () => {
    for (let i = 1; i <= 25; i++) {
      t.clock.set(`2027-01-04T12:${String(i).padStart(2, "0")}:00+02:00`);
      await add({ content: `Nro ${i}`, ...(i <= 3 ? { vehicleId: mercedes } : {}) });
    }

    const page1 = await api.ok(LIISA, "get", "/api/notes"); // spec 011 A15
    const page2 = await api.ok(LIISA, "get", "/api/notes?page=2");

    expect(page1).toMatchObject({ page: 1, pageSize: 20, total: 25 });
    expect(contents(page1.items)).toEqual(Array.from({ length: 20 }, (_, i) => `Nro ${25 - i}`));
    expect(contents(page2.items)).toEqual(["Nro 5", "Nro 4", "Nro 3", "Nro 2", "Nro 1"]);
    expect(contents(await notes(`?vehicleId=${mercedes}`))).toEqual(["Nro 3", "Nro 2", "Nro 1"]);
  });

  it("A15: aikaväli koskee luontipäivää tai liitettyä päivää Suomen aikana (O5, O9)", async () => {
    t.clock.set("2027-01-04T00:30:00+02:00"); // UTC:nä vielä 3.1.
    await add({ content: "Yöllä kirjoitettu" });
    t.clock.set("2027-01-05T12:00:00+02:00");
    await add({ content: "Liitetty maanantaihin", date: "2027-01-04" });
    await add({ content: "Tiistain oma" });

    expect(contents(await notes("?from=2027-01-04&to=2027-01-04"))).toEqual([
      "Liitetty maanantaihin",
      "Yöllä kirjoitettu",
    ]); // spec 011 O9
    expect(contents(await notes("?from=2027-01-03&to=2027-01-03"))).toEqual([]);
  });

  it("A16: vuoro ja eri auto", async () => {
    await add({ content: "Vaihdettu Caddyyn klo 12", shiftId, vehicleId: caddy }); // spec 011 A16, O10

    expect(await notes()).toMatchObject([{ shift: { id: shiftId }, vehicle: { id: caddy } }]);
  });

  it("O6: muistiinpanon voi liittää myös menneeseen vuoroon", async () => {
    t.clock.set("2027-02-01T12:00:00+02:00");

    expect((await post({ content: "Jälkikäteen", shiftId })).status).toBe(201); // spec 011 O6
  });
});

describe("spec 011 – hylkäykset", () => {
  it.each<[Method, string]>([
    ["get", "/api/notes"],
    ["post", "/api/notes"],
    ["put", `/api/notes/${UNKNOWN_ID}`],
    ["delete", `/api/notes/${UNKNOWN_ID}`],
  ])("H1 ja H9: kirjautumaton %s %s → 401 AUTH_REQUIRED", async (method, path) => {
    await add({ content: "Sisäinen asia" });

    const res = await api.call(null, method, path); // spec 011 H1, H9

    expectRejected(res, 401, "AUTH_REQUIRED");
    expect(JSON.stringify(res.body)).not.toContain("Sisäinen asia");
  });

  it.each([
    ["", "required"],
    [" \n ", "required"],
    ["a".repeat(2501), "tooLong"],
  ])("H2: virheellinen sisältö (tapaus %#) → 422 FIELD_INVALID", async (content, reason) => {
    const id = await add();

    for (const res of [await post({ content }), await put(id, { content })]) {
      expectRejected(res, 422, "FIELD_INVALID"); // spec 011 H2
      expect(res.body.details).toMatchObject({ field: "content", reason });
    }
    expect(contents(await notes())).toEqual(["Kahvinkeitin rikki"]);
  });

  it("H2: sisältö puuttuu pyynnöstä → 400 INVALID_REQUEST", async () => {
    expectRejected(await post({ vehicleId: mercedes }), 400, "INVALID_REQUEST"); // spec 011 H2
  });

  it("H3: vuoroa ei ole tai se on poistettu → 422 REFERENCE_NOT_FOUND", async () => {
    await api.ok(MIKKO, "delete", `/api/shifts/${shiftId}`);

    for (const id of [shiftId, UNKNOWN_ID]) {
      const res = await post({ content: "x", shiftId: id }); // spec 011 H3
      expectRejected(res, 422, "REFERENCE_NOT_FOUND");
      expect(res.body.details.field).toBe("shiftId");
    }
  });

  it("H4: auto on poistettu → 422 REFERENCE_NOT_FOUND", async () => {
    await api.ok(MIKKO, "delete", `/api/vehicles/${caddy}`);

    const res = await post({ content: "x", vehicleId: caddy }); // spec 011 H4

    expectRejected(res, 422, "REFERENCE_NOT_FOUND");
    expect(res.body.details.field).toBe("vehicleId");
  });

  it("vanhan liitoksen poistettuun autoon voi säilyttää muokatessa (M7)", async () => {
    const id = await add({ vehicleId: caddy });
    await api.ok(MIKKO, "delete", `/api/vehicles/${caddy}`);

    const res = await put(id, { content: "Korjattu teksti", vehicleId: caddy });

    expect(res.status).toBe(200);
  });

  it("H5: toinen työntekijä ei voi muokata eikä poistaa → 403 FORBIDDEN", async () => {
    const id = await add();

    expectRejected(await put(id, { content: "Muutettu" }, LIISA), 403, "FORBIDDEN"); // spec 011 H5
    expectRejected(await remove(id, LIISA), 403, "FORBIDDEN");
    expect(contents(await notes())).toEqual(["Kahvinkeitin rikki"]);
  });

  it("H6: SuperAdmin ei voi muokata toisen muistiinpanoa → 403 FORBIDDEN", async () => {
    const id = await add();

    expectRejected(await put(id, { content: "Muutettu" }, MIKKO), 403, "FORBIDDEN"); // spec 011 H6
  });

  it("H7: pyynnön kirjoittaja ja luontiaika ohitetaan", async () => {
    const res = await post({
      content: "x",
      authorId: await api.idOf(LIISA),
      authorName: "Liisa Laine",
      createdAt: "2020-01-01T00:00:00+02:00",
    }); // spec 011 H7

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ authorName: "Matti Virtanen", createdAt: mon("12:00") });
  });

  it.each([UNKNOWN_ID, "abc"])("H8: muistiinpanoa %s ei ole → 404 NOTE_NOT_FOUND", async (id) => {
    expectRejected(await put(id, { content: "x" }), 404, "NOTE_NOT_FOUND"); // spec 011 H8
    expectRejected(await remove(id), 404, "NOTE_NOT_FOUND");
  });

  it("virheellinen päivä → 400 INVALID_REQUEST", async () => {
    expectRejected(await post({ content: "x", date: "2027-02-30" }), 400, "INVALID_REQUEST"); // rajapinta.md, Ajat
  });
});
