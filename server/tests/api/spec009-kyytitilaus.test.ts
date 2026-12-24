import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ApiClient, ARTO, MATTI, MIKKO, UNKNOWN_ID } from "./apiClient.js";
import { createTestApp, type TestApp } from "./testApp.js";

/**
 * Speksi 009 – Kyytitilaus, HTTP:n yli oikeaa testikantaa vasten (A83).
 * Reitit: rajapinta.md, /api/ride-orders. Sovellus on nginxin takana (TRUST_PROXY=true),
 * joten kävijän IP-osoite tulee otsikosta X-Forwarded-For.
 * Sähköpostien tekstit: tests/infrastructure/renderEmail.test.ts. Lomake, ohjetekstit (A5) ja
 * linkki kirjautumisen kautta (A8) testataan frontendissä.
 */

const mon = (time: string): string => `2027-01-04T${time}:00+02:00`;
const TUE = "2027-01-05T08:00:00+02:00";
const WED = "2027-01-06T08:00:00+02:00";
const IP = "203.0.113.7";
const DEVICE = "Mozilla/5.0 (iPhone)";

let t: TestApp;
let api: ApiClient;
let mercedes: string;
let caddy: string;

const form = (overrides: object = {}) => ({
  name: "Anna Asiakas",
  phone: "+358 40 123-4567",
  email: "anna@example.com",
  pickupAddress: "Hallituskatu 1",
  destination: "Lentokenttä",
  pickupTime: TUE,
  passengers: 2,
  consent: true,
  language: "fi",
  ...overrides,
});
const submit = (overrides: object = {}, ip = IP) =>
  api.call(null, "post", "/api/ride-orders", form(overrides), {
    "X-Forwarded-For": ip,
    "User-Agent": DEVICE,
  });

interface Order {
  id: string;
  status: string;
  name: string;
}
const list = (): Promise<Order[]> => api.ok(MIKKO, "get", "/api/ride-orders");

/** Lähettää tilauksen, tyhjentää sähköpostit ja palauttaa tunnisteen (tilaaja ei saa sitä). */
async function order(overrides: object = {}): Promise<string> {
  const before = new Set((await list()).map((o) => o.id));
  const res = await submit(overrides, `198.51.100.${before.size + 1}`);
  if (res.status !== 201) throw new Error(`Tilaus: ${res.status} ${JSON.stringify(res.body)}`);
  t.emails.clear();
  const added = (await list()).find((o) => !before.has(o.id));
  if (!added) throw new Error("Tilausta ei tallennettu");
  return added.id;
}

const get = (id: string, as: string | null = MIKKO) =>
  api.call(as, "get", `/api/ride-orders/${id}`);
const accept = (id: string, body: object = {}, as: string | null = MIKKO) =>
  api.call(as, "post", `/api/ride-orders/${id}/accept`, body);
const reject = (id: string, body: object = {}, as: string | null = MIKKO) =>
  api.call(as, "post", `/api/ride-orders/${id}/reject`, body);
const setStatus = (id: string, status: "InUse" | "InService") =>
  api.ok(MIKKO, "put", `/api/vehicles/${id}/status`, { status });
const options = () => api.ok(null, "get", "/api/ride-orders/options");

function expectRejected(
  res: { status: number; body: { code: string } },
  status: number,
  code: string,
) {
  expect({ status: res.status, code: res.body.code }).toEqual({ status, code });
}

beforeAll(() => {
  t = createTestApp({ now: mon("12:00"), trustProxy: true });
  api = new ApiClient(t);
});

beforeEach(async () => {
  await t.resetDatabase();
  t.clock.set(mon("12:00"));
  t.emails.clear();
  await api.seedStaff();
  const vehicle = async (name: string, registrationNumber: string, taxi: string, seats: number) =>
    (
      await api.okForm(MIKKO, "post", "/api/vehicles", {
        name,
        registrationNumber,
        taxiNumber: taxi,
        seats,
      })
    ).id;
  mercedes = await vehicle("Mercedes-Benz E", "ABC-123", "12944", 4);
  caddy = await vehicle("VW Caddy Maxi", "XYZ-1", "13001", 7);
});

afterAll(async () => {
  await t.close();
});

describe("spec 009 – onnistuneet tilanteet", () => {
  it("A1: kirjautumaton lähettää tilauksen, ja palvelin asettaa tiedot", async () => {
    const res = await submit(); // spec 009 A1

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ status: "New" });
    const [saved] = await list();
    expect(saved).toMatchObject({
      status: "New",
      name: "Anna Asiakas",
      phone: "+358 40 123-4567",
      email: "anna@example.com",
      pickupAddress: "Hallituskatu 1",
      destination: "Lentokenttä",
      pickupTime: TUE,
      passengers: 2,
      language: "fi",
      ipAddress: IP,
      device: DEVICE,
      consentAt: mon("12:00"),
      createdAt: mon("12:00"),
      pickupTimePassed: false,
      canAccept: true,
      canReject: true,
    });
  });

  it("A2: molemmat SuperAdminit saavat ilmoituksen ilman tilaajan tietoja", async () => {
    await submit(); // spec 009 A2

    expect(t.emails.sent.map((e) => e.to).sort()).toEqual([ARTO, MIKKO]);
    const [saved] = await list();
    expect(t.emails.sent[0]).toMatchObject({
      kind: "NewRideOrder",
      rideOrderId: saved?.id,
      pickupTime: new Date(TUE),
      passengers: 2,
      device: DEVICE,
      ipAddress: IP,
    });
    expect(JSON.stringify(t.emails.sent)).not.toMatch(
      /Anna|123-4567|anna@|Hallituskatu|Lentokenttä/,
    );
  });

  it("A3: toivottu auto ja lisätiedot", async () => {
    await submit({ vehicleId: caddy, details: "Iso matkalaukku", passengers: 6 }); // spec 009 A3

    expect(await list()).toMatchObject([
      {
        requestedVehicle: {
          id: caddy,
          name: "VW Caddy Maxi",
          taxiNumber: "13001",
          isDeleted: false,
        },
        details: "Iso matkalaukku",
        passengers: 6,
      },
    ]);
  });

  it("A4: huollossa oleva auto ei ole valittavana", async () => {
    expect(await options()).toMatchObject({ canOrder: true, maxPassengers: 7 });

    await setStatus(caddy, "InService"); // spec 009 A4

    expect(await options()).toEqual({
      canOrder: true,
      maxPassengers: 4,
      vehicles: [{ id: mercedes, name: "Mercedes-Benz E", seats: 4, taxiNumber: "12944" }],
    });
  });

  it("A6: hyväksyntä viestin kanssa tilaajan kielellä", async () => {
    const id = await order({ language: "en" });

    const res = await accept(id, { message: "Hinta noin 35 €" }); // spec 009 A6

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      emailSent: true,
      rideOrder: {
        id,
        status: "Accepted",
        decidedByName: "Mikko Muttilainen",
        decidedAt: mon("12:00"),
        responseSentAt: mon("12:00"),
        message: "Hinta noin 35 €",
        canAccept: false,
        canReject: false,
      },
    });
    expect(t.emails.sent).toMatchObject([
      {
        kind: "RideOrderAccepted",
        to: "anna@example.com",
        language: "en",
        message: "Hinta noin 35 €",
      },
    ]);
  });

  it("A7: hylkäys ilman viestiä", async () => {
    const res = await reject(await order()); // spec 009 A7

    expect(res.body.rideOrder.status).toBe("Rejected");
    expect(t.emails.sent).toMatchObject([{ kind: "RideOrderRejected", message: null }]);
  });

  it("A8: pelkkä avaaminen ei muuta tilaa", async () => {
    const id = await order();

    expect((await get(id)).body.status).toBe("New"); // spec 009 A8, R13
    expect((await get(id)).body.status).toBe("New");
  });

  it("A9: ilmoituksen lähetys epäonnistuu, tilaus tallentuu", async () => {
    t.emails.failing = true;

    const res = await submit(); // spec 009 A9

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ status: "New" });
    expect(await list()).toHaveLength(1);
    expect(t.logger.text()).not.toMatch(/Anna|123-4567|anna@|Hallituskatu/); // kielto 9
  });

  it("A10: vastauksen lähetys epäonnistuu, päätös säilyy", async () => {
    const id = await order();
    t.emails.failing = true;

    const res = await accept(id); // spec 009 A10

    expect(res.body).toMatchObject({
      emailSent: false,
      rideOrder: { status: "Accepted", phone: "+358 40 123-4567" },
    });
    expect((await get(id)).body.responseSentAt ?? null).toBeNull();
  });

  it("A11: hallintalistan järjestys", async () => {
    const wednesday = await order({ pickupTime: WED });
    const accepted = await order();
    await accept(accepted);
    const tuesday = await order();

    expect((await list()).map((o) => o.id)).toEqual([tuesday, wednesday, accepted]); // spec 009 A11
  });

  it("A12: poisto kuukauden jälkeen tilasta riippumatta", async () => {
    t.clock.set("2026-12-04T11:00:00+02:00");
    const old = await order({ pickupTime: "2026-12-05T08:00:00+02:00" });
    await accept(old);
    t.clock.set("2026-12-04T12:01:00+02:00");
    const kept = await order({ pickupTime: "2026-12-05T08:00:00+02:00" });
    t.clock.set(mon("12:00"));

    await t.purgeRideOrders(); // spec 009 A12

    expect((await list()).map((o) => o.id)).toEqual([kept]);
    expect(await t.countRows("ride_orders")).toBe(1);
    expectRejected(await get(old), 404, "RIDE_ORDER_NOT_FOUND"); // spec 009 H17
  });

  it("A13: raja-arvot", async () => {
    let n = 0;
    for (const overrides of [
      { name: "a", phone: "12345", pickupAddress: "a", destination: "b", passengers: 1 },
      { name: "a".repeat(100), phone: "1".repeat(20), passengers: 7 },
      { pickupAddress: "a".repeat(200), destination: "b".repeat(200) },
      { details: "a".repeat(1000) },
      { pickupTime: mon("14:00") },
      { pickupTime: "2027-04-04T12:00:00+03:00" }, // kesäaika on alkanut
    ]) {
      n += 1;
      expect((await submit(overrides, `192.0.2.${n}`)).status).toBe(201); // spec 009 A13
    }
  });

  it("A14: HTML palautetaan sellaisenaan", async () => {
    const id = await order({ details: "<b>Kiire</b>" }); // spec 009 A14

    expect((await get(id)).body.details).toBe("<b>Kiire</b>");
  });

  it("A15: mennyt noutoaika näkyy, ja tilauksen voi hylätä", async () => {
    const id = await order({ pickupTime: mon("14:00") });
    t.clock.set(mon("15:00"));

    expect((await get(id)).body).toMatchObject({
      pickupTimePassed: true,
      canAccept: false,
      canReject: true,
    }); // spec 009 A15
    expect((await reject(id)).status).toBe(200);
    expect(t.emails.sent).toHaveLength(1);
  });
});

describe("spec 009 – hylkäykset", () => {
  /** Hylätty lomake ei tallenna tilausta eikä lähetä sähköpostia. */
  async function expectNothingSaved() {
    expect(await list()).toEqual([]);
    expect(t.emails.sent).toEqual([]);
  }

  it.each([
    "name",
    "phone",
    "email",
    "pickupAddress",
    "destination",
    "pickupTime",
    "passengers",
    "consent",
    "language",
  ])("H1: %s puuttuu → 400 INVALID_REQUEST", async (field) => {
    expectRejected(await submit({ [field]: undefined }), 400, "INVALID_REQUEST"); // spec 009 H1
    await expectNothingSaved();
  });

  it.each([
    [{ name: "  " }, "name", "required"], // spec 009 H1
    [{ destination: "" }, "destination", "required"],
    [{ name: "a".repeat(101) }, "name", "tooLong"], // spec 009 H3
    [{ phone: "1234" }, "phone", "tooShort"],
    [{ phone: "1".repeat(21) }, "phone", "tooLong"],
    [{ phone: "040 abcdef" }, "phone", "format"],
    [{ pickupAddress: "a".repeat(201) }, "pickupAddress", "tooLong"],
    [{ details: "a".repeat(1001) }, "details", "tooLong"],
  ])("H1 ja H3: virheellinen kenttä (tapaus %#)", async (overrides, field, reason) => {
    const res = await submit(overrides);

    expectRejected(res, 422, "FIELD_INVALID");
    expect(res.body.details).toMatchObject({ field, reason });
    await expectNothingSaved();
  });

  it.each([
    [{ email: "matti@" }, "INVALID_EMAIL"], // spec 009 H2
    [{ pickupTime: mon("11:59") }, "PICKUP_TIME_OUT_OF_RANGE"], // spec 009 H4
    [{ pickupTime: mon("13:59") }, "PICKUP_TIME_OUT_OF_RANGE"],
    [{ pickupTime: "2027-04-04T12:01:00+03:00" }, "PICKUP_TIME_OUT_OF_RANGE"],
    [{ passengers: 0 }, "PASSENGERS_OUT_OF_RANGE"], // spec 009 H5
    [{ passengers: 8 }, "PASSENGERS_OUT_OF_RANGE"],
    [{ passengers: 2.5 }, "PASSENGERS_OUT_OF_RANGE"],
    [{ consent: false }, "CONSENT_REQUIRED"], // spec 009 H9
  ])("H2, H4, H5 ja H9: %j → 422 %s", async (overrides, code) => {
    expectRejected(await submit(overrides), 422, code);
    await expectNothingSaved();
  });

  it("H6: enemmän henkilöitä kuin toivotussa autossa", async () => {
    const res = await submit({ vehicleId: mercedes, passengers: 5 }); // spec 009 H6

    expectRejected(res, 422, "PASSENGERS_EXCEED_VEHICLE");
    expect(res.body.details.max).toBe(4);
  });

  it("H7: toivottu auto huollossa, poistettu tai tuntematon", async () => {
    await setStatus(caddy, "InService");
    expectRejected(await submit({ vehicleId: caddy }), 422, "VEHICLE_NOT_AVAILABLE"); // spec 009 H7

    await api.ok(MIKKO, "delete", `/api/vehicles/${caddy}`);
    expectRejected(await submit({ vehicleId: caddy }), 422, "VEHICLE_NOT_AVAILABLE");
    expectRejected(await submit({ vehicleId: UNKNOWN_ID }), 422, "VEHICLE_NOT_AVAILABLE");
    await expectNothingSaved();
  });

  it("H8: yksikään auto ei ole käytössä", async () => {
    await setStatus(caddy, "InService");
    await setStatus(mercedes, "InService");

    expectRejected(await submit(), 409, "NO_VEHICLES_AVAILABLE"); // spec 009 H8
    expect(await options()).toMatchObject({ canOrder: false, vehicles: [] });
  });

  it("H10: kuudes tilaus tunnissa samasta osoitteesta", async () => {
    for (let i = 0; i < 5; i++) expect((await submit()).status).toBe(201);
    t.clock.advanceMinutes(20);

    const res = await submit(); // spec 009 H10

    expectRejected(res, 429, "TOO_MANY_RIDE_ORDERS");
    expect(res.headers["retry-after"]).toBe("2400");
    expect(res.body.details.retryAfterSeconds).toBe(2400);
    expect((await submit({}, "203.0.113.8")).status).toBe(201);
    t.clock.advanceMinutes(40);
    expect((await submit()).status).toBe(201);
  });

  it("H11: palvelimen asettamat tiedot ohitetaan pyynnöstä", async () => {
    await submit({
      ipAddress: "1.2.3.4",
      device: "Väärä",
      createdAt: "2020-01-01T00:00:00+02:00",
      status: "Accepted",
      decidedById: await api.idOf(MIKKO),
    }); // spec 009 H11

    const [saved] = await list();
    expect(saved).toMatchObject({
      status: "New",
      ipAddress: IP,
      device: DEVICE,
      createdAt: mon("12:00"),
    });
    expect((saved as { decidedByName?: string | null }).decidedByName ?? null).toBeNull();
  });

  it.each([
    ["H12: työntekijä", MATTI, 403, "FORBIDDEN"],
    ["H13: kirjautumaton", null, 401, "AUTH_REQUIRED"],
  ] as const)("%s", async (_who, as, status, code) => {
    const id = await order();

    for (const res of [
      await api.call(as, "get", "/api/ride-orders"),
      await get(id, as),
      await accept(id, {}, as),
      await reject(id, {}, as),
    ]) {
      expectRejected(res, status, code); // spec 009 H12, H13
      expect(JSON.stringify(res.body)).not.toContain("Anna");
    }
    expect((await get(id)).body.status).toBe("New");
  });

  it("H14: jo käsitelty tilaus", async () => {
    const id = await order();
    await accept(id);

    expectRejected(await accept(id), 409, "RIDE_ORDER_ALREADY_DECIDED"); // spec 009 H14
    expectRejected(await reject(id), 409, "RIDE_ORDER_ALREADY_DECIDED");
    expect((await get(id)).body.status).toBe("Accepted");
    expect(t.emails.sent).toHaveLength(1);
  });

  it("H15: kaksi päätöstä yhtä aikaa, tilaaja saa yhden sähköpostin", async () => {
    const id = await order();

    const responses = await Promise.all([accept(id, {}, MIKKO), reject(id, {}, ARTO)]); // spec 009 H15

    expect(responses.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(responses.find((r) => r.status === 409)?.body.code).toBe("RIDE_ORDER_ALREADY_DECIDED");
    expect(t.emails.sent).toHaveLength(1);
  });

  it("H16: liian pitkä viesti", async () => {
    const id = await order();

    const res = await accept(id, { message: "a".repeat(1001) }); // spec 009 H16

    expectRejected(res, 422, "FIELD_INVALID");
    expect(res.body.details).toMatchObject({ field: "message", reason: "tooLong", max: 1000 });
    expect((await accept(id, { message: "a".repeat(1000) })).status).toBe(200);
  });

  it.each([UNKNOWN_ID, "abc"])("H17: tilausta %s ei ole", async (id) => {
    for (const res of [await get(id), await accept(id), await reject(id)]) {
      expectRejected(res, 404, "RIDE_ORDER_NOT_FOUND"); // spec 009 H17
    }
  });

  it("H18: mennyttä noutoaikaa ei voi hyväksyä ohi frontin", async () => {
    const id = await order({ pickupTime: mon("14:00") });
    t.clock.set(mon("14:01"));

    expectRejected(await accept(id), 409, "PICKUP_TIME_PASSED"); // spec 009 H18
    expect(t.emails.sent).toEqual([]);
  });
});
