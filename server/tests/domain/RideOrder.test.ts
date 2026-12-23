import { describe, expect, it } from "vitest";
import { RideOrder } from "../../src/domain/rideOrders/RideOrder.js";

/**
 * Entiteetti RideOrder: kentät (R1, 009 O1), noutoaika (R2), suostumus (R9) ja päätös (R8, R11, R14, R15).
 * Henkilömäärä riippuu autoista, joten se testataan use casessa (R3).
 */

const NOW = new Date("2027-01-04T12:00:00+02:00");
const LIMITS = {
  nameMaxLength: 100,
  emailMaxLength: 100,
  phoneMinLength: 5,
  phoneMaxLength: 20,
  addressMaxLength: 200,
  detailsMaxLength: 1000,
  // Rajat laskee use case portilla LocalTime, koska kuukausi riippuu kesäajasta (A110).
  earliestPickup: new Date("2027-01-04T14:00:00+02:00"),
  latestPickup: new Date("2027-04-04T12:00:00+03:00"),
};
const INPUT = {
  name: "Anna Asiakas",
  phone: "+358 40 123-4567",
  email: "anna@example.com",
  pickupAddress: "Hallituskatu 1",
  destination: "Lentokenttä",
  pickupTime: new Date("2027-01-05T08:00:00+02:00"),
  passengers: 2,
  requestedVehicleId: null as string | null,
  details: null as string | null,
  consent: true,
  language: "fi" as const,
  ipAddress: "203.0.113.7",
  device: "Mozilla/5.0",
};

const create = (overrides: Partial<typeof INPUT> = {}) =>
  RideOrder.create({ id: "t1", ...INPUT, ...overrides }, LIMITS, NOW);

function order(): RideOrder {
  const result = create();
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
}

const code = (result: { ok: boolean; error?: { code: string } }) => result.error?.code ?? "OK";
const DECISION = { decidedById: "mikko", message: null as string | null };
const MESSAGE = { messageMaxLength: 1000 };

describe("RideOrder.create", () => {
  it("luo Uuden tilauksen, jossa suostumuksen aika on palvelimen kellosta", () => {
    expect(order()).toMatchObject({
      status: "New",
      createdAt: NOW,
      consentAt: NOW,
      decidedById: null,
      decidedAt: null,
      message: null,
      responseSentAt: null,
    }); // spec 009 A1
  });

  it.each([
    { name: "a" }, // spec 009 A13
    { name: "a".repeat(100) },
    { phone: "12345" },
    { phone: "1".repeat(20) },
    { pickupAddress: "a", destination: "a".repeat(200) },
    { details: "a".repeat(1000) },
    { details: "  " },
    { pickupTime: LIMITS.earliestPickup },
    { pickupTime: LIMITS.latestPickup },
  ])("hyväksyy raja-arvon (tapaus %#)", (overrides) => {
    expect(code(create(overrides))).toBe("OK");
  });

  it.each([
    [{ name: " " }, "name required"], // spec 009 H1
    [{ phone: "" }, "phone required"],
    [{ pickupAddress: " " }, "pickupAddress required"],
    [{ destination: "" }, "destination required"],
    [{ name: "a".repeat(101) }, "name tooLong"], // spec 009 H3
    [{ phone: "1234" }, "phone tooShort"],
    [{ phone: "1".repeat(21) }, "phone tooLong"],
    [{ phone: "040 abc 12" }, "phone format"],
    [{ pickupAddress: "a".repeat(201) }, "pickupAddress tooLong"],
    [{ destination: "a".repeat(201) }, "destination tooLong"],
    [{ details: "a".repeat(1001) }, "details tooLong"],
  ])("hylkää kentän (tapaus %#)", (overrides, expected) => {
    const result = create(overrides);

    expect(
      result.ok ? "OK" : `${result.error.details?.["field"]} ${result.error.details?.["reason"]}`,
    ).toBe(expected);
    expect(code(result)).toBe("FIELD_INVALID");
  });

  it.each(["", "matti@"])("hylkää sähköpostin %j", (email) => {
    expect(code(create({ email }))).toBe("INVALID_EMAIL"); // spec 009 H2, K2
  });

  it("hylkää noutoajan minuutin rajan ulkopuolella", () => {
    const early = new Date(LIMITS.earliestPickup.getTime() - 60_000);
    const late = new Date(LIMITS.latestPickup.getTime() + 60_000);

    expect(code(create({ pickupTime: early }))).toBe("PICKUP_TIME_OUT_OF_RANGE"); // spec 009 H4
    expect(code(create({ pickupTime: late }))).toBe("PICKUP_TIME_OUT_OF_RANGE");
  });

  it("hylkää ilman suostumusta", () => {
    expect(code(create({ consent: false }))).toBe("CONSENT_REQUIRED"); // spec 009 H9
  });
});

describe("RideOrder.accept ja reject", () => {
  it.each(["accept", "reject"] as const)("%s tallentaa päätöksen ja viestin", (method) => {
    const o = order();

    const result = o[method]({ decidedById: "mikko", message: " Hinta 35 € " }, MESSAGE, NOW); // spec 009 A6, A7

    expect(result.ok).toBe(true);
    expect(o).toMatchObject({
      status: method === "accept" ? "Accepted" : "Rejected",
      decidedById: "mikko",
      decidedAt: NOW,
      message: "Hinta 35 €",
    });
  });

  it("toinen päätös hylätään, ja ensimmäinen jää voimaan", () => {
    for (const first of ["accept", "reject"] as const) {
      for (const second of ["accept", "reject"] as const) {
        const o = order();
        o[first](DECISION, MESSAGE, NOW);
        const status = o.status;

        expect(code(o[second]({ ...DECISION, decidedById: "arto" }, MESSAGE, NOW))).toBe(
          "RIDE_ORDER_ALREADY_DECIDED",
        ); // spec 009 H14
        expect(o).toMatchObject({ status, decidedById: "mikko" });
      }
    }
  });

  it("mennyttä noutoaikaa ei voi hyväksyä, mutta voi hylätä", () => {
    const o = order();
    const pickup = INPUT.pickupTime;
    const justBefore = new Date(pickup.getTime() - 60_000);
    const justAfter = new Date(pickup.getTime() + 60_000);

    expect(o.isPickupTimePassed(justBefore)).toBe(false);
    expect(o.isPickupTimePassed(justAfter)).toBe(true);
    expect(code(o.accept(DECISION, MESSAGE, justAfter))).toBe("PICKUP_TIME_PASSED"); // spec 009 H18
    expect(o.status).toBe("New");
    expect(code(o.reject(DECISION, MESSAGE, justAfter))).toBe("OK"); // spec 009 A15
  });

  it("viesti on enintään 1000 merkkiä, ja tyhjä tarkoittaa puuttuvaa", () => {
    const o = order();

    expect(code(o.accept({ ...DECISION, message: "a".repeat(1001) }, MESSAGE, NOW))).toBe(
      "FIELD_INVALID",
    ); // spec 009 H16
    expect(o.status).toBe("New");
    expect(code(o.accept({ ...DECISION, message: "  " }, MESSAGE, NOW))).toBe("OK");
    expect(o.message).toBeNull();
  });
});

describe("RideOrder.markResponseSent", () => {
  it("tallentaa ajan, jolloin päätös lähti tilaajalle", () => {
    const o = order();
    o.accept(DECISION, MESSAGE, NOW);

    o.markResponseSent(NOW); // spec 009 A6, R12

    expect(o.responseSentAt).toEqual(NOW);
  });
});
