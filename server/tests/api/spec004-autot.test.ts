import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sha256 } from "../application/fakes/sha256.js";
import { ApiClient } from "./apiClient.js";
import { gif, jpeg, jpegOfSize, MB, brokenJpeg, png } from "./images.js";
import { createTestApp, type TestApp } from "./testApp.js";

/**
 * Speksi 004 – Autot, HTTP:n yli oikeaa testikantaa vasten (A83). Reitit: rajapinta.md, /api/vehicles.
 *
 * Vuoroja tarvitsevat kohdat (A4–A6, A9, H8, H9) ovat lopussa omana osionaan (speksi 005),
 * samoin A10, joka tarvitsee reitin GET /api/site/home (speksi 010).
 */

const NOW = "2027-01-05T10:00:00+02:00";
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000999";

type Method = "get" | "post" | "put" | "delete";

let t: TestApp;
let mikko: string;
let matti: string;

const proace = (overrides: object = {}) => ({
  name: "Toyota Proace",
  registrationNumber: "ABC-123",
  taxiNumber: "13001",
  seats: 8,
  ...overrides,
});

async function login(email: string): Promise<string> {
  const res = await request(t.app)
    .post("/api/auth/login")
    .send({ email, password: sha256("Taksi-2026") });
  expect(res.status).toBe(200);
  return res.body.accessToken;
}

/** Auton lisäys ja muokkaus ovat kuvallisia lomakkeita, muut pyynnöt JSON:ia (rajapinta.md). */
function call(token: string | null, method: Method, path: string, body?: object) {
  const req = request(t.app)[method](path);
  if (token !== null) req.set("Authorization", `Bearer ${token}`);
  if (body && /^\/api\/vehicles(\/[^/]+)?$/.test(path))
    return req.field("data", JSON.stringify(body));
  return body ? req.send(body) : req;
}

async function create(overrides: object = {}): Promise<string> {
  const res = await call(mikko, "post", "/api/vehicles", proace(overrides));
  expect(res.status).toBe(201);
  return res.body.id;
}

async function list(): Promise<Record<string, unknown>[]> {
  return (await call(mikko, "get", "/api/vehicles")).body;
}

beforeAll(() => {
  t = createTestApp({ now: NOW });
});

beforeEach(async () => {
  await t.resetDatabase();
  await t.resetUploads();
  t.clock.set(NOW);
  await t.seedUser({
    email: "mikko@taksimikkeli.com",
    password: "Taksi-2026",
    role: "SuperAdmin",
    name: "Mikko",
  });
  await t.seedUser({ email: "matti@taksimikkeli.com", password: "Taksi-2026" });
  mikko = await login("mikko@taksimikkeli.com");
  matti = await login("matti@taksimikkeli.com");
});

afterAll(async () => {
  await t.close();
});

describe("spec 004 – onnistuneet tilanteet", () => {
  it("A1: seed kahdesti luo tasan kaksi autoa", async () => {
    await t.seedVehicles();
    await t.seedVehicles(); // spec 004 A1

    expect(await list()).toMatchObject([
      { name: "Mercedes-Benz E", taxiNumber: "12944", seats: 4, status: "InUse" },
      { name: "Volkswagen Caddy Maxi", taxiNumber: "0", seats: 4, status: "InUse" },
    ]);
  });

  it("A2: SuperAdmin lisää auton, ja numerot siistitään", async () => {
    const res = await call(
      mikko,
      "post",
      "/api/vehicles",
      proace({ registrationNumber: " abc-123 ", taxiNumber: " 13001 " }),
    ); // spec 004 A2

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ id: expect.any(String), ...proace(), status: "InUse" });
  });

  it("A3: muokkaus ilman rekisterinumeron muutosta", async () => {
    const id = await create();
    const changed = proace({ name: "Proace Verso", taxiNumber: "13002", seats: 7 });

    const res = await call(mikko, "put", `/api/vehicles/${id}`, changed); // spec 004 A3

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id, ...changed, status: "InUse" });
    expect(await list()).toEqual([res.body]);
  });

  it("A4 ja A5: auto huoltoon ja takaisin käyttöön", async () => {
    const id = await create();

    for (const status of ["InService", "InUse"]) {
      const res = await call(mikko, "put", `/api/vehicles/${id}/status`, { status }); // spec 004 A4, A5
      expect(res.status).toBe(200);
      expect(res.body.status).toBe(status);
      expect(await list()).toMatchObject([{ id, status }]);
    }
  });

  it("A6: poistettu auto poistuu listalta", async () => {
    const id = await create();

    const res = await call(mikko, "delete", `/api/vehicles/${id}`); // spec 004 A6

    expect(res.status).toBe(204);
    expect(await list()).toEqual([]);
  });

  it("A7: työntekijä näkee autot ja niiden tilan", async () => {
    const id = await create();

    const res = await call(matti, "get", "/api/vehicles"); // spec 004 A7

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject([{ id, ...proace(), status: "InUse" }]);
  });

  it.each([
    { name: "a", registrationNumber: "A", taxiNumber: "1", seats: 1 },
    {
      name: "a".repeat(100),
      registrationNumber: "A".repeat(10),
      taxiNumber: "1".repeat(10),
      seats: 8,
    },
  ])("A8: raja-arvot kelpaavat (tapaus %#)", async (body) => {
    expect((await call(mikko, "post", "/api/vehicles", body)).status).toBe(201); // spec 004 A8
  });

  it("A9: poistetun auton numeroilla voi lisätä uuden auton", async () => {
    const old = await create();
    await call(mikko, "delete", `/api/vehicles/${old}`);

    const id = await create(); // spec 004 A9

    expect(id).not.toBe(old);
    expect(await list()).toHaveLength(1);
  });
});

describe("spec 004 – hylkäykset", () => {
  const changes: [Method, string, object?][] = [
    ["post", "/api/vehicles", proace({ registrationNumber: "UUSI-1", taxiNumber: "1" })],
    ["put", "/api/vehicles/{id}", proace({ name: "Muutettu" })],
    ["put", "/api/vehicles/{id}/status", { status: "InService" }],
    ["delete", "/api/vehicles/{id}"],
  ];

  it.each(changes)("H1: työntekijä kutsuu %s %s → 403 FORBIDDEN", async (method, path, body) => {
    const id = await create();
    const before = await list();

    const res = await call(matti, method, path.replace("{id}", id), body); // spec 004 H1

    expect(res.status).toBe(403);
    expect(res.body.code).toBe("FORBIDDEN");
    expect(await list()).toEqual(before);
  });

  it.each([["get", "/api/vehicles"] as [Method, string, object?], ...changes])(
    "H2: kirjautumaton kutsuu %s %s → 401 AUTH_REQUIRED",
    async (method, path, body) => {
      const res = await call(null, method, path.replace("{id}", UNKNOWN_ID), body); // spec 004 H2

      expect(res.status).toBe(401);
      expect(res.body.code).toBe("AUTH_REQUIRED");
    },
  );

  it.each([
    [{ name: "   " }, "name"], // spec 004 H3
    [{ name: "a".repeat(101) }, "name"], // spec 004 H3
    [{ registrationNumber: "" }, "registrationNumber"], // spec 004 H4
    [{ registrationNumber: "A".repeat(11) }, "registrationNumber"], // spec 004 H4
    [{ seats: 0 }, "seats"], // spec 004 H5
    [{ seats: 9 }, "seats"], // spec 004 H5
    [{ seats: 2.5 }, "seats"], // spec 004 H5
    [{ taxiNumber: "" }, "taxiNumber"], // spec 004 H11
    [{ taxiNumber: "1".repeat(11) }, "taxiNumber"], // spec 004 H11
    [{ taxiNumber: "12A44" }, "taxiNumber"], // spec 004 H11
  ])("H3–H5, H11: %j → 422 FIELD_INVALID", async (overrides, field) => {
    const id = await create();

    for (const [method, path] of [
      ["post", "/api/vehicles"],
      ["put", `/api/vehicles/${id}`],
    ] as const) {
      const res = await call(mikko, method, path, proace(overrides));
      expect(res.status).toBe(422);
      expect(res.body).toMatchObject({ code: "FIELD_INVALID", details: { field } });
    }
    expect(await list()).toMatchObject([{ id, ...proace(), status: "InUse" }]);
  });

  it.each(["name", "registrationNumber", "taxiNumber", "seats"])(
    "H3–H5, H11: kenttä %s puuttuu → 400 INVALID_REQUEST",
    async (field) => {
      const res = await call(mikko, "post", "/api/vehicles", proace({ [field]: undefined }));

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_REQUEST");
    },
  );

  it("tuntematon tila → 400 INVALID_REQUEST", async () => {
    const id = await create();

    const res = await call(mikko, "put", `/api/vehicles/${id}/status`, { status: "Broken" });

    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_REQUEST");
  });

  it.each([
    [{ registrationNumber: "abc-123", taxiNumber: "2" }, "REGISTRATION_NUMBER_TAKEN"], // spec 004 H6
    [{ registrationNumber: "XYZ-1", taxiNumber: "13001" }, "TAXI_NUMBER_TAKEN"], // spec 004 H12
  ])("H6, H12: %j → 409 %s lisätessä ja muokatessa", async (overrides, code) => {
    await create();
    const other = await create({ registrationNumber: "XYZ-1", taxiNumber: "2" });

    // Lisäyksessä vain testattava numero on varattu.
    const fresh =
      code === "TAXI_NUMBER_TAKEN" ? { registrationNumber: "N-1" } : { taxiNumber: "9" };
    const added = await call(mikko, "post", "/api/vehicles", proace({ ...overrides, ...fresh }));
    const updated = await call(mikko, "put", `/api/vehicles/${other}`, proace(overrides));

    for (const res of [added, updated]) {
      expect(res.status).toBe(409);
      expect(res.body.code).toBe(code);
    }
  });

  it.each([
    ["sama rekisterinumero", "taxiNumber", "REGISTRATION_NUMBER_TAKEN"], // spec 004 H7
    ["sama autonumero", "registrationNumber", "TAXI_NUMBER_TAKEN"], // C3
  ])("H7: %s kahdessa samanaikaisessa lisäyksessä", async (_name, differing, code) => {
    const responses = await Promise.all(
      ["1", "2"].map((n) => call(mikko, "post", "/api/vehicles", proace({ [differing]: n }))),
    );

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(responses.find((r) => r.status === 409)?.body.code).toBe(code);
  });

  it.each(["poistettu", "tuntematon", "ei-uuid"])(
    "H10: %s auto → 404 VEHICLE_NOT_FOUND",
    async (kind) => {
      const deleted = await create();
      await call(mikko, "delete", `/api/vehicles/${deleted}`);
      const ids: Record<string, string> = {
        poistettu: deleted,
        tuntematon: UNKNOWN_ID,
        "ei-uuid": "abc",
      };

      for (const [method, path, body] of changes.slice(1)) {
        const res = await call(mikko, method, path.replace("{id}", ids[kind] ?? ""), body); // spec 004 H10
        expect(res.status).toBe(404);
        expect(res.body.code).toBe("VEHICLE_NOT_FOUND");
      }
    },
  );
});

describe("spec 004 – vuorot ja sivusto (vaativat speksit 005 ja 010)", () => {
  const MIKKO = "mikko@taksimikkeli.com";
  const TOMORROW = "2027-01-06";
  let api: ApiClient;
  let vehicleId: string;

  beforeEach(async () => {
    api = new ApiClient(t);
    vehicleId = await create();
  });

  async function addShift(startsAt: string, endsAt: string, createdAt = NOW) {
    t.clock.set(createdAt);
    const driverId = await api.idOf("matti@taksimikkeli.com");
    await api.ok(MIKKO, "post", "/api/shifts", { driverId, vehicleId, startsAt, endsAt });
    t.clock.set(NOW);
  }

  const addUpcoming = () => addShift(`${TOMORROW}T08:00:00+02:00`, `${TOMORROW}T16:00:00+02:00`);

  async function calendar() {
    return api.ok(MIKKO, "get", "/api/calendar?from=2027-01-04&to=2027-01-06");
  }

  it("A4 ja A5: vuorot säilyvät huollossa, ja varoitus näkyy vain sen ajan", async () => {
    await addUpcoming();
    await addShift(`${TOMORROW}T18:00:00+02:00`, `${TOMORROW}T20:00:00+02:00`);
    const warnings = async () =>
      (await calendar()).shifts.map((s: { vehicleInService: boolean }) => s.vehicleInService);

    await api.ok(MIKKO, "put", `/api/vehicles/${vehicleId}/status`, { status: "InService" });
    expect(await warnings()).toEqual([true, true]); // spec 004 A4, C4

    await api.ok(MIKKO, "put", `/api/vehicles/${vehicleId}/status`, { status: "InUse" });
    expect(await warnings()).toEqual([false, false]); // spec 004 A5
    await addShift(`${TOMORROW}T21:00:00+02:00`, `${TOMORROW}T22:00:00+02:00`);
    expect((await calendar()).shifts).toHaveLength(3);
  });

  it("A6 ja A9: päättynyt vuoro pysyy poistetulla autolla, vaikka numerot otetaan uudelleen", async () => {
    await addShift(
      "2027-01-04T08:00:00+02:00",
      "2027-01-04T16:00:00+02:00",
      "2027-01-04T07:00:00+02:00",
    );

    await api.ok(MIKKO, "delete", `/api/vehicles/${vehicleId}`); // spec 004 A6, C5
    await create({ name: "Uusi auto" }); // spec 004 A9

    expect((await calendar()).shifts).toMatchObject([
      { vehicle: { id: vehicleId, name: "Toyota Proace", isDeleted: true } },
    ]);
  });

  it("A10: kaluston korteissa on nimi, paikat ja autonumero, ei muuta", async () => {
    const inService = await create({
      name: "Caddy",
      registrationNumber: "A-2",
      taxiNumber: "2",
      seats: 4,
    });
    const deleted = await create({ registrationNumber: "A-3", taxiNumber: "3" });
    await api.ok(MIKKO, "put", `/api/vehicles/${inService}/status`, { status: "InService" });
    await api.ok(MIKKO, "delete", `/api/vehicles/${deleted}`);

    const home = await api.ok(null, "get", "/api/site/home?lang=fi"); // spec 004 A10, C7

    expect(home.fleet).toEqual([
      { name: "Caddy", seats: 4, taxiNumber: "2", image: null },
      { name: "Toyota Proace", seats: 8, taxiNumber: "13001", image: null },
    ]);
  });

  it("H8: tuleva vuoro estää poiston → 409 VEHICLE_HAS_UPCOMING_SHIFTS", async () => {
    await addUpcoming();

    const res = await api.call(MIKKO, "delete", `/api/vehicles/${vehicleId}`); // spec 004 H8

    expect(res.status).toBe(409);
    expect(res.body.code).toBe("VEHICLE_HAS_UPCOMING_SHIFTS");
    expect(await list()).toHaveLength(1);
  });

  it("H9: vuoro kesken estää poiston → 409 VEHICLE_HAS_ACTIVE_SHIFT", async () => {
    await addShift(
      "2027-01-05T08:00:00+02:00",
      "2027-01-05T16:00:00+02:00",
      "2027-01-05T07:00:00+02:00",
    );

    const res = await api.call(MIKKO, "delete", `/api/vehicles/${vehicleId}`); // spec 004 H9

    expect(res.status).toBe(409);
    expect(res.body.code).toBe("VEHICLE_HAS_ACTIVE_SHIFT");
    expect(await list()).toHaveLength(1);
  });
});

describe("spec 004 – auton kuva (C8)", () => {
  const MIKKO = "mikko@taksimikkeli.com";
  const FIRST = "autot/toyota-proace.webp";
  let api: ApiClient;

  beforeEach(() => {
    api = new ApiClient(t);
  });

  const send = (
    method: "post" | "put",
    path: string,
    overrides: object = {},
    ...images: Buffer[]
  ) =>
    api.form(
      MIKKO,
      method,
      path,
      proace(overrides),
      images.map((bytes) => ({ bytes })),
    );
  const add = async (overrides: object = {}, ...images: Buffer[]): Promise<string> => {
    const res = await send("post", "/api/vehicles", overrides, ...images);
    expect(res.status).toBe(201);
    return res.body.id;
  };

  it("A11: kuva näkyy autolistalla ja kaluston kortissa sivun kielellä", async () => {
    await add({ imageAlt: { fi: "Musta tila-auto", en: "Black van" } }, await jpeg(400, 300)); // spec 004 A11

    const image = { url: `/kuvat/${FIRST}`, width: 400, height: 300 };
    expect(await list()).toMatchObject([
      { image: { ...image, alt: { fi: "Musta tila-auto", en: "Black van" } } },
    ]);
    const home = await api.ok(null, "get", "/api/site/home?lang=en");
    expect(home.fleet[0].image).toEqual({ ...image, alt: { text: "Black van", lang: "en" } });
    const file = await request(t.app).get(`/kuvat/${FIRST}`);
    expect(file.headers["content-type"]).toBe("image/webp");
  });

  it("A12: vaihto ja poisto poistavat vanhan tiedoston, ja numero kasvaa", async () => {
    const id = await add({}, await jpeg());
    const path = `/api/vehicles/${id}`;

    await send("put", path, {}, await png()); // spec 004 A12
    expect(await t.uploadedFiles()).toEqual(["autot/toyota-proace-2.webp"]);
    expect((await send("put", path, { removeImage: true })).body.image).toBeNull();
    expect(await t.uploadedFiles()).toEqual([]);
    await send("put", path, {}, await jpeg());
    expect(await t.uploadedFiles()).toEqual(["autot/toyota-proace-3.webp"]);
  });

  it("A13 ja A14: kuva säilyy muokkauksessa ja huollossa, mutta poistuu auton mukana", async () => {
    const id = await add({}, await jpeg());

    await send("put", `/api/vehicles/${id}`, { name: "Proace Verso" }); // spec 004 A13
    await api.ok(MIKKO, "put", `/api/vehicles/${id}/status`, { status: "InService" });
    expect(await list()).toMatchObject([{ image: { url: `/kuvat/${FIRST}` } }]);

    await api.ok(MIKKO, "delete", `/api/vehicles/${id}`); // spec 004 A14
    expect(await t.uploadedFiles()).toEqual([]);
  });

  it("A15: samannimiset autot saavat eri tiedostot myös samaan aikaan lisättyinä", async () => {
    const image = await jpeg();

    await Promise.all(
      ["1", "2"].map((n) => add({ registrationNumber: `A-${n}`, taxiNumber: n }, image)),
    ); // spec 004 A15

    expect(await t.uploadedFiles()).toEqual(["autot/toyota-proace-2.webp", FIRST]);
  });

  it("H13: väärä tyyppi, liian suuri ja kaksi kuvaa hylätään", async () => {
    const cases: [Buffer[], number, string][] = [
      [[await gif()], 422, "IMAGE_TYPE_NOT_ALLOWED"],
      [[await jpegOfSize(15 * MB + 1)], 422, "IMAGE_TOO_LARGE"],
      [[await jpeg(), await jpeg()], 422, "TOO_MANY_IMAGES"],
    ];
    for (const [images, status, code] of cases) {
      const res = await send("post", "/api/vehicles", {}, ...images); // spec 004 H13
      expect({ status: res.status, code: res.body.code }).toEqual({ status, code });
    }
    expect(await list()).toEqual([]);
  });

  it("H14: kuvateksti ilman kuvaa tai liian pitkä teksti hylätään", async () => {
    for (const res of [
      await send("post", "/api/vehicles", { imageAlt: { fi: "Auto" } }), // spec 004 H14
      await send("post", "/api/vehicles", { imageAlt: { fi: "a".repeat(151) } }, await jpeg()),
    ]) {
      expect(res.status).toBe(422);
      expect(res.body).toMatchObject({ code: "FIELD_INVALID", details: { field: "imageAlt" } });
    }
    expect(await t.uploadedFiles()).toEqual([]);
  });

  it("H15: hylätty muutos säilyttää auton ja vanhan kuvan", async () => {
    const id = await add({}, await jpeg());
    await add({ registrationNumber: "XYZ-1", taxiNumber: "1" });
    const before = await list();
    const path = `/api/vehicles/${id}`;

    const broken = await send("put", path, { name: "Uusi" }, await brokenJpeg()); // spec 004 H15
    const taken = await send("put", path, { registrationNumber: "XYZ-1" }, await jpeg());

    expect(broken.body.code).toBe("IMAGE_UNREADABLE");
    expect(taken.body.code).toBe("REGISTRATION_NUMBER_TAKEN");
    expect(await list()).toEqual(before);
    expect(await t.uploadedFiles()).toEqual([FIRST]);
  });
});
