import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApiClient, LIISA, MATTI, MIKKO, ARTO, UNKNOWN_ID, type Method } from "./apiClient.js";
import { createTestApp, type TestApp } from "./testApp.js";

/**
 * Speksi 005 – Vuorokalenteri, HTTP:n yli oikeaa testikantaa vasten (A83).
 * Reitit: rajapinta.md, /api/shifts, GET /api/calendar ja GET /api/vehicles/on-duty.
 * Nykyhetki on ma 4.1.2027 kello 12:00, kuten speksin esimerkeissä.
 */

const mon = (time: string): string => `2027-01-04T${time}:00+02:00`;
const tue = (time: string): string => `2027-01-05T${time}:00+02:00`;
const wed = (time: string): string => `2027-01-06T${time}:00+02:00`;

let t: TestApp;
let api: ApiClient;
let matti: string;
let liisa: string;
let mercedes: string;
let caddy: string;

interface ShiftBody {
  driverId: string;
  vehicleId: string;
  startsAt: string;
  endsAt: string;
  info?: string;
}

/** Matin vuoro Mercedeksellä ti 8–16, jota testi muuttaa. */
const shift = (overrides: Partial<ShiftBody> = {}): ShiftBody => ({
  driverId: matti,
  vehicleId: mercedes,
  startsAt: tue("08:00"),
  endsAt: tue("16:00"),
  ...overrides,
});

const post = (body: object, as: string | null = MIKKO) => api.call(as, "post", "/api/shifts", body);
const put = (id: string, body: object, as: string | null = MIKKO) =>
  api.call(as, "put", `/api/shifts/${id}`, body);
const remove = (id: string, as: string | null = MIKKO) =>
  api.call(as, "delete", `/api/shifts/${id}`);

async function add(overrides: Partial<ShiftBody> = {}): Promise<string> {
  return (await api.ok(MIKKO, "post", "/api/shifts", shift(overrides))).id;
}

/** Vuoro, joka lisättiin aamulla ja on nyt kesken (ma 8–16) tai jo päättynyt. */
async function addThisMorning(overrides: Partial<ShiftBody> = {}): Promise<string> {
  t.clock.set(mon("06:00"));
  const id = await add({ startsAt: mon("08:00"), endsAt: mon("16:00"), ...overrides });
  t.clock.set(mon("12:00"));
  return id;
}

async function calendar(from = "2027-01-04", to = "2027-01-06", as = MATTI) {
  return api.ok(as, "get", `/api/calendar?from=${from}&to=${to}`);
}

async function expectRejected(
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
  matti = await api.idOf(MATTI);
  liisa = await api.idOf(LIISA);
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
});

afterAll(async () => {
  await t.close();
});

describe("spec 005 – onnistuneet tilanteet", () => {
  it("A1: SuperAdmin lisää vuoron", async () => {
    const res = await post(shift({ info: " Aamuvuoro " })); // spec 005 A1

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(String),
      driver: { id: matti, name: "Matti Virtanen" },
      vehicle: {
        id: mercedes,
        name: "Mercedes-Benz E",
        taxiNumber: "12944",
        status: "InUse",
        isDeleted: false,
      },
      startsAt: tue("08:00"),
      endsAt: tue("16:00"),
      info: "Aamuvuoro",
      createdByName: "Mikko Muttilainen",
      notes: [],
      vehicleInService: false,
      canEdit: true,
      canEditEndOnly: false,
      canDelete: true,
    });
  });

  it("A2: SuperAdmin lisää vuoron itselleen", async () => {
    const res = await post(shift({ driverId: await api.idOf(MIKKO) })); // spec 005 A2

    expect(res.status).toBe(201);
    expect(res.body.driver.name).toBe("Mikko Muttilainen");
  });

  it("A3: kaksi autoa yhtä aikaa eri kuljettajilla", async () => {
    await add();

    expect((await post(shift({ driverId: liisa, vehicleId: caddy }))).status).toBe(201); // spec 005 A3
  });

  it("A4: vuoronvaihto täsmälleen toisen päättyessä", async () => {
    await add();

    const res = await post(
      shift({ driverId: liisa, startsAt: tue("16:00"), endsAt: wed("00:00") }),
    ); // spec 005 A4, V8

    expect(res.status).toBe(201);
  });

  it("A5: yövuoro on yksi vuoro, joka näkyy molempina päivinä", async () => {
    const id = await add({ startsAt: tue("22:00"), endsAt: wed("06:00") }); // spec 005 A5

    for (const day of ["2027-01-05", "2027-01-06"]) {
      const { shifts } = await calendar(day, day);
      expect(shifts.map((s: { id: string }) => s.id)).toEqual([id]);
    }
    expect((await calendar()).shifts).toHaveLength(1);
  });

  it("A6: tasan 24 tunnin vuoro", async () => {
    expect((await post(shift({ endsAt: wed("08:00") }))).status).toBe(201); // spec 005 A6
  });

  it("A7: tulevan vuoron aika ja kuljettaja vaihtuvat", async () => {
    const id = await add();

    const res = await put(
      id,
      shift({ driverId: liisa, startsAt: tue("10:00"), endsAt: tue("18:00") }),
    ); // spec 005 A7

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      id,
      driver: { name: "Liisa Laine" },
      startsAt: tue("10:00"),
      endsAt: tue("18:00"),
    });
    expect((await calendar()).shifts).toHaveLength(1);
  });

  it("A8: kuljettaja sairastuu, ja toinen jatkaa samalla minuutilla", async () => {
    const id = await addThisMorning();

    const ended = await put(id, shift({ startsAt: mon("08:00"), endsAt: mon("12:00") })); // spec 005 A8
    const next = await post(
      shift({ driverId: liisa, startsAt: mon("12:00"), endsAt: mon("16:00") }),
    );

    expect([ended.status, next.status]).toEqual([200, 201]);
    expect((await calendar()).shifts).toMatchObject([
      { driver: { name: "Matti Virtanen" }, startsAt: mon("08:00"), endsAt: mon("12:00") },
      { driver: { name: "Liisa Laine" }, startsAt: mon("12:00"), endsAt: mon("16:00") },
    ]);
  });

  it("A8: kuluva minuutti kelpaa, vaikka sekunteja on kulunut (O2)", async () => {
    t.clock.set("2027-01-04T12:00:45+02:00");

    const res = await post(shift({ startsAt: mon("12:00"), endsAt: mon("16:00") })); // spec 005 O2

    expect(res.status).toBe(201);
  });

  it("A9: kesken olevaa vuoroa jatketaan", async () => {
    const id = await addThisMorning();

    const res = await put(id, shift({ startsAt: mon("08:00"), endsAt: mon("18:00") })); // spec 005 A9

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      endsAt: mon("18:00"),
      canEdit: false,
      canEditEndOnly: true,
      canDelete: false,
    });
  });

  it("A10: tulevan vuoron poisto säilyttää muistiinpanon (vaatii speksin 011)", async () => {
    const id = await add();
    await api.ok(MATTI, "post", "/api/notes", { content: "Hae avaimet", shiftId: id });

    const res = await remove(id); // spec 005 A10, M7

    expect(res.status).toBe(204);
    expect((await calendar()).shifts).toEqual([]);
    const notes = await api.ok(MATTI, "get", "/api/notes");
    expect(notes.items).toHaveLength(1);
    expect(notes.items[0].shift ?? null).toBeNull();
  });

  it("A11: työntekijä näkee kaikkien vuorot mutta ei voi muuttaa niitä", async () => {
    await add({ driverId: liisa, info: "Kela-ajo" });

    const body = await calendar(); // spec 005 A11, V6

    expect(body).toMatchObject({ from: "2027-01-04", to: "2027-01-06", dayNotes: [] });
    expect(body.shifts).toMatchObject([
      {
        driver: { name: "Liisa Laine" },
        vehicle: { name: "Mercedes-Benz E" },
        startsAt: tue("08:00"),
        endsAt: tue("16:00"),
        info: "Kela-ajo",
        canEdit: false,
        canEditEndOnly: false,
        canDelete: false,
      },
    ]);
  });

  it("A11: vuoroihin ja päiviin liitetyt muistiinpanot (vaatii speksin 011)", async () => {
    const id = await add();
    await api.ok(MATTI, "post", "/api/notes", { content: "Hae avaimet", shiftId: id });
    await api.ok(MATTI, "post", "/api/notes", { content: "Katu suljettu", date: "2027-01-06" });

    const body = await calendar(); // spec 005 A11, M4

    expect(body.shifts[0].notes).toMatchObject([{ content: "Hae avaimet" }]);
    expect(body.dayNotes).toMatchObject([
      { date: "2027-01-06", notes: [{ content: "Katu suljettu" }] },
    ]);
  });

  it("A12: reunan yli jatkuva vuoro on haussa mukana, reunaan päättyvä ei", async () => {
    t.clock.set("2027-01-03T20:00:00+02:00");
    const night = await add({ startsAt: "2027-01-03T22:00:00+02:00", endsAt: mon("06:00") });
    await add({
      driverId: liisa,
      vehicleId: caddy,
      startsAt: "2027-01-03T21:00:00+02:00",
      endsAt: mon("00:00"),
    });

    const { shifts } = await calendar("2027-01-04", "2027-01-04"); // spec 005 A12, V8

    expect(shifts.map((s: { id: string }) => s.id)).toEqual([night]);
  });

  it("A13: 62 päivän haku", async () => {
    const res = await api.call(MATTI, "get", "/api/calendar?from=2027-01-01&to=2027-03-03"); // spec 005 A13

    expect(res.status).toBe(200);
  });

  it("A14: huollossa olevan auton vuorossa on varoitus, kunnes auto vaihdetaan", async () => {
    const id = await add();
    await api.ok(MIKKO, "put", `/api/vehicles/${mercedes}/status`, { status: "InService" });
    expect((await calendar()).shifts[0].vehicleInService).toBe(true); // spec 005 A14, C4

    const res = await put(id, shift({ vehicleId: caddy }));

    expect(res.status).toBe(200);
    expect((await calendar()).shifts[0].vehicleInService).toBe(false);
  });

  it("A15: autot nyt ajossa ja huollossa", async () => {
    const id = await addThisMorning();
    await api.ok(MIKKO, "put", `/api/vehicles/${caddy}/status`, { status: "InService" });

    const body = await api.ok(MATTI, "get", "/api/vehicles/on-duty"); // spec 005 A15

    expect(body).toEqual({
      at: mon("12:00"),
      onDuty: [
        {
          vehicle: { id: mercedes, name: "Mercedes-Benz E", taxiNumber: "12944" },
          driverName: "Matti Virtanen",
          shiftId: id,
          endsAt: mon("16:00"),
        },
      ],
      inService: [{ id: caddy, name: "Volkswagen Caddy Maxi", taxiNumber: "13001" }],
    });
  });

  it("O6: kesken olevan vuoron päättymisaikaa voi muuttaa, vaikka auto on huollossa", async () => {
    const id = await addThisMorning();
    await api.ok(MIKKO, "put", `/api/vehicles/${mercedes}/status`, { status: "InService" });

    const res = await put(id, shift({ startsAt: mon("08:00"), endsAt: mon("13:00") })); // spec 005 O6

    expect(res.status).toBe(200);
  });

  it("O1: kesto lasketaan todellisina tunteina kesäaikaan siirryttäessä", async () => {
    // Yö 27.–28.3.2027 on tunnin lyhyempi: la 8 – su 9 kesäaikaa on tasan 24 h.
    const start = "2027-03-27T08:00:00+02:00";

    expect(
      (await post(shift({ startsAt: start, endsAt: "2027-03-28T09:00:00+03:00" }))).status,
    ).toBe(201); // spec 005 O1
  });
});

describe("spec 005 – hylkäykset", () => {
  it("H1: työntekijä ei voi muuttaa vuoroja, ei edes omaansa", async () => {
    const id = await add();

    for (const res of [
      await post(shift({ startsAt: wed("08:00"), endsAt: wed("16:00") }), MATTI),
      await put(id, shift({ endsAt: tue("12:00") }), MATTI),
      await remove(id, MATTI),
    ]) {
      await expectRejected(res, 403, "FORBIDDEN"); // spec 005 H1
    }
    expect((await calendar()).shifts).toMatchObject([{ endsAt: tue("16:00") }]);
  });

  it.each<[Method, string]>([
    ["get", "/api/calendar?from=2027-01-04&to=2027-01-06"],
    ["get", "/api/vehicles/on-duty"],
    ["post", "/api/shifts"],
    ["put", `/api/shifts/${UNKNOWN_ID}`],
    ["delete", `/api/shifts/${UNKNOWN_ID}`],
  ])("H2: kirjautumaton %s %s → 401 AUTH_REQUIRED", async (method, path) => {
    await expectRejected(await api.call(null, method, path), 401, "AUTH_REQUIRED"); // spec 005 H2
  });

  it("H3: auto on jo vuorossa → 409 VEHICLE_ON_SHIFT", async () => {
    await add();

    await expectRejected(
      await post(shift({ driverId: liisa, startsAt: tue("15:59"), endsAt: tue("20:00") })),
      409,
      "VEHICLE_ON_SHIFT",
    ); // spec 005 H3
  });

  it("H4: kuljettaja on jo vuorossa → 409 DRIVER_ON_SHIFT", async () => {
    await add();

    await expectRejected(
      await post(shift({ vehicleId: caddy, startsAt: tue("12:00"), endsAt: tue("20:00") })),
      409,
      "DRIVER_ON_SHIFT",
    ); // spec 005 H4
  });

  it("H3 ja H4: sama esto pätee muokattaessa", async () => {
    await add();
    const id = await add({ driverId: liisa, vehicleId: caddy });

    await expectRejected(await put(id, shift({ driverId: liisa })), 409, "VEHICLE_ON_SHIFT"); // spec 005 O5, V2
    await expectRejected(await put(id, shift({ vehicleId: caddy })), 409, "DRIVER_ON_SHIFT"); // V3
  });

  it.each(["08:00", "07:59"])("H5: loppu %s, alku 08:00 → 422 INVALID_TIME_RANGE", async (end) => {
    await expectRejected(await post(shift({ endsAt: tue(end) })), 422, "INVALID_TIME_RANGE"); // spec 005 H5
  });

  it("H6: 24 h 1 min → 422 SHIFT_TOO_LONG", async () => {
    await expectRejected(await post(shift({ endsAt: wed("08:01") })), 422, "SHIFT_TOO_LONG"); // spec 005 H6
  });

  it.each(["driverId", "vehicleId", "startsAt", "endsAt"])(
    "H7: %s puuttuu → 400 INVALID_REQUEST",
    async (field) => {
      await expectRejected(await post({ ...shift(), [field]: undefined }), 400, "INVALID_REQUEST"); // spec 005 H7
    },
  );

  it("H8: poistettu kuljettaja tai auto → 422 REFERENCE_NOT_FOUND", async () => {
    await api.ok(MIKKO, "delete", `/api/users/${liisa}`);
    await api.ok(MIKKO, "delete", `/api/vehicles/${caddy}`);

    for (const [field, body] of [
      ["driverId", shift({ driverId: liisa })],
      ["vehicleId", shift({ vehicleId: caddy })],
      ["driverId", shift({ driverId: UNKNOWN_ID })],
      ["vehicleId", shift({ vehicleId: UNKNOWN_ID })],
    ] as const) {
      const res = await post(body); // spec 005 H8, V4
      await expectRejected(res, 422, "REFERENCE_NOT_FOUND");
      expect(res.body.details.field).toBe(field);
    }
  });

  it("H9: auto huollossa → 409 VEHICLE_IN_SERVICE lisätessä ja vaihdettaessa", async () => {
    const id = await add();
    await api.ok(MIKKO, "put", `/api/vehicles/${caddy}/status`, { status: "InService" });

    await expectRejected(
      await post(shift({ driverId: liisa, vehicleId: caddy })),
      409,
      "VEHICLE_IN_SERVICE",
    ); // spec 005 H9
    await expectRejected(await put(id, shift({ vehicleId: caddy })), 409, "VEHICLE_IN_SERVICE");
  });

  it("H9: tulevaa vuoroa ei voi muokata vaihtamatta huollossa olevaa autoa (O6)", async () => {
    const id = await add();
    await api.ok(MIKKO, "put", `/api/vehicles/${mercedes}/status`, { status: "InService" });

    await expectRejected(await put(id, shift({ endsAt: tue("15:00") })), 409, "VEHICLE_IN_SERVICE"); // spec 005 O6
  });

  it("H10: alku menneisyydessä → 422 SHIFT_START_IN_PAST", async () => {
    const past = { startsAt: mon("11:59"), endsAt: mon("16:00") };
    const id = await add();

    await expectRejected(await post(shift(past)), 422, "SHIFT_START_IN_PAST"); // spec 005 H10
    await expectRejected(await put(id, shift(past)), 422, "SHIFT_START_IN_PAST");
  });

  it("H11: kesken olevasta voi muuttaa vain päättymisaikaa → 409 SHIFT_ONLY_END_EDITABLE", async () => {
    const id = await addThisMorning();
    const now = { startsAt: mon("08:00"), endsAt: mon("16:00") };

    for (const change of [
      { startsAt: mon("09:00") },
      { driverId: liisa },
      { vehicleId: caddy },
      { info: "Uusi lisätieto" },
    ]) {
      await expectRejected(
        await put(id, shift({ ...now, ...change })),
        409,
        "SHIFT_ONLY_END_EDITABLE",
      ); // spec 005 H11
    }
  });

  it("H12: päättyminen menneisyyteen → 422 SHIFT_END_IN_PAST", async () => {
    const id = await addThisMorning();

    await expectRejected(
      await put(id, shift({ startsAt: mon("08:00"), endsAt: mon("11:59") })),
      422,
      "SHIFT_END_IN_PAST",
    ); // spec 005 H12
  });

  it("H13: jatko seuraavan vuoron päälle hylätään", async () => {
    const id = await addThisMorning();
    await add({ driverId: liisa, startsAt: mon("16:00"), endsAt: mon("20:00") });
    const longer = shift({ startsAt: mon("08:00"), endsAt: mon("17:00") });

    await expectRejected(await put(id, longer), 409, "VEHICLE_ON_SHIFT"); // spec 005 H13
  });

  it("H13: jatko kuljettajan seuraavan vuoron päälle hylätään", async () => {
    const id = await addThisMorning();
    await add({ vehicleId: caddy, startsAt: mon("16:00"), endsAt: mon("20:00") });
    const longer = shift({ startsAt: mon("08:00"), endsAt: mon("17:00") });

    await expectRejected(await put(id, longer), 409, "DRIVER_ON_SHIFT"); // spec 005 H13
  });

  it("H14: jatko yli 24 tuntiin → 422 SHIFT_TOO_LONG", async () => {
    const id = await addThisMorning();

    await expectRejected(
      await put(id, shift({ startsAt: mon("08:00"), endsAt: tue("08:01") })),
      422,
      "SHIFT_TOO_LONG",
    ); // spec 005 H14
  });

  it("H15: kesken olevan poisto → 409 SHIFT_ALREADY_STARTED", async () => {
    await expectRejected(await remove(await addThisMorning()), 409, "SHIFT_ALREADY_STARTED"); // spec 005 H15
  });

  it("H16: päättynyt vuoro → 409 SHIFT_ENDED, myös täsmälleen päättymishetkellä", async () => {
    const id = await addThisMorning({ endsAt: mon("12:00") });

    await expectRejected(
      await put(id, shift({ startsAt: mon("08:00"), endsAt: mon("13:00") })),
      409,
      "SHIFT_ENDED",
    ); // spec 005 H16
    await expectRejected(await remove(id), 409, "SHIFT_ENDED");
  });

  it("H17: samalle autolle kaksi vuoroa yhtä aikaa → vain toinen onnistuu", async () => {
    const responses = await Promise.all([
      post(shift(), MIKKO),
      post(shift({ driverId: liisa, startsAt: tue("12:00"), endsAt: tue("20:00") }), ARTO),
    ]); // spec 005 H17, V2

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(responses.find((r) => r.status === 409)?.body.code).toBe("VEHICLE_ON_SHIFT");
    expect((await calendar()).shifts).toHaveLength(1);
  });

  it("H17: samalle kuljettajalle kaksi vuoroa yhtä aikaa → vain toinen onnistuu (V3)", async () => {
    const responses = await Promise.all([
      post(shift(), MIKKO),
      post(shift({ vehicleId: caddy }), ARTO),
    ]);

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(responses.find((r) => r.status === 409)?.body.code).toBe("DRIVER_ON_SHIFT");
  });

  it.each([
    ["auto", () => `/api/vehicles/${mercedes}`],
    ["kuljettaja", () => `/api/users/${matti}`],
  ])("%s poistetaan samalla, kun vuoro lisätään → poistetulle ei jää vuoroa", async (_, path) => {
    const [added, removed] = await Promise.all([
      post(shift(), MIKKO),
      api.call(ARTO, "delete", path()),
    ]); // C5, K8

    const { shifts } = await calendar("2027-01-04", "2027-01-06", LIISA);
    expect([201, 422]).toContain(added.status);
    expect([204, 409]).toContain(removed.status);
    if (removed.status === 204) expect(shifts).toEqual([]);
    else expect(shifts).toHaveLength(1);
  });

  it("H18: 63 päivän haku → 422 CALENDAR_RANGE_TOO_LONG", async () => {
    await expectRejected(
      await api.call(MATTI, "get", "/api/calendar?from=2027-01-01&to=2027-03-04"),
      422,
      "CALENDAR_RANGE_TOO_LONG",
    ); // spec 005 H18
  });

  it.each([
    "/api/calendar",
    "/api/calendar?from=2027-01-04",
    "/api/calendar?from=2027-01-04&to=huomenna",
    "/api/calendar?from=2027-02-30&to=2027-03-01",
  ])("%s → 400 INVALID_REQUEST", async (path) => {
    await expectRejected(await api.call(MATTI, "get", path), 400, "INVALID_REQUEST"); // rajapinta.md
  });

  it("haun loppu ennen alkua → 422 INVALID_TIME_RANGE", async () => {
    await expectRejected(
      await api.call(MATTI, "get", "/api/calendar?from=2027-01-06&to=2027-01-04"),
      422,
      "INVALID_TIME_RANGE",
    );
  });

  it.each([UNKNOWN_ID, "abc"])("H19: vuoroa %s ei ole → 404 SHIFT_NOT_FOUND", async (id) => {
    await expectRejected(await put(id, shift()), 404, "SHIFT_NOT_FOUND"); // spec 005 H19
    await expectRejected(await remove(id), 404, "SHIFT_NOT_FOUND");
  });

  it("H20: lisätieto 501 merkkiä → 422 FIELD_INVALID, 500 kelpaa", async () => {
    const res = await post(shift({ info: "a".repeat(501) })); // spec 005 H20, V10

    await expectRejected(res, 422, "FIELD_INVALID");
    expect(res.body.details).toMatchObject({ field: "info", reason: "tooLong", max: 500 });
    expect((await post(shift({ info: "a".repeat(500) }))).status).toBe(201);
  });

  it("sekunnit hylätään → 422 FIELD_INVALID (rajapinta.md, Ajat)", async () => {
    const res = await post(shift({ startsAt: "2027-01-05T08:00:30+02:00" }));

    await expectRejected(res, 422, "FIELD_INVALID");
    expect(res.body.details.field).toBe("startsAt");
  });
});
