import { beforeEach, describe, expect, it } from "vitest";
import { AcceptRideOrder } from "../../src/application/rideOrders/AcceptRideOrder.js";
import { GetRideOrder } from "../../src/application/rideOrders/GetRideOrder.js";
import { GetRideOrderOptions } from "../../src/application/rideOrders/GetRideOrderOptions.js";
import { ListRideOrders } from "../../src/application/rideOrders/ListRideOrders.js";
import { PurgeOldRideOrders } from "../../src/application/rideOrders/PurgeOldRideOrders.js";
import { RejectRideOrder } from "../../src/application/rideOrders/RejectRideOrder.js";
import { SubmitRideOrder } from "../../src/application/rideOrders/SubmitRideOrder.js";
import { DeleteVehicle } from "../../src/application/vehicles/DeleteVehicle.js";
import { SetVehicleStatus } from "../../src/application/vehicles/SetVehicleStatus.js";
import type { User } from "../../src/domain/users/User.js";
import { at, codeOf, ContentFixture, valueOf } from "./fakes/contentFixture.js";
import { testSettings } from "./fakes/testSettings.js";

/** Kyytitilauksen use caset: autot (R3, C6), raja (R6), sähköpostit (R7, R12), oikeus (R8, R11) ja poisto (R10). */

let f: ContentFixture;
let mikko: User;
let arto: User;
let matti: User;
let mercedes: string;
let caddy: string;

async function start(settings = testSettings()) {
  f = new ContentFixture("2027-01-04T12:00:00+02:00", settings);
  ({ mikko, matti } = await f.seedStaff());
  arto = await f.seedUser({ email: "arto@taksimikkeli.com", role: "SuperAdmin", name: "Arto" });
  mercedes = await f.createId(mikko, { name: "Mercedes", seats: 4 });
  caddy = await f.createId(mikko, {
    name: "Caddy",
    seats: 7,
    registrationNumber: "XYZ-1",
    taxiNumber: "2",
  });
}

beforeEach(() => start());

const INPUT = {
  name: "Anna Asiakas",
  phone: "0401234567",
  email: "anna@example.com",
  pickupAddress: "Hallituskatu 1",
  destination: "Lentokenttä",
  pickupTime: at("08:00", "2027-01-05"),
  passengers: 2,
  consent: true,
  language: "fi" as const,
  ipAddress: "203.0.113.7",
  device: "Mozilla/5.0",
};
const submit = (overrides: object = {}) =>
  new SubmitRideOrder(f.deps).execute({ ...INPUT, ...overrides });
/** Lähettää tilauksen, tyhjentää sähköpostit ja palauttaa tunnisteen. */
async function orderId(overrides: object = {}): Promise<string> {
  valueOf(await submit(overrides));
  f.emails.clear();
  const last = f.uow.rideOrders.all().at(-1);
  if (!last) throw new Error("Tilausta ei tallennettu");
  return last.id;
}
const accept = (rideOrderId: string, message?: string, actor = mikko) =>
  new AcceptRideOrder(f.deps).execute({
    currentUser: f.actor(actor),
    rideOrderId,
    ...(message === undefined ? {} : { message }),
  });
const reject = (rideOrderId: string, actor = mikko) =>
  new RejectRideOrder(f.deps).execute({ currentUser: f.actor(actor), rideOrderId });
const setStatus = (vehicleId: string, status: "InUse" | "InService") =>
  new SetVehicleStatus({ unitOfWork: f.uow }).execute({
    currentUser: f.actor(mikko),
    vehicleId,
    status,
  });

describe("SubmitRideOrder", () => {
  it("ilmoittaa jokaiselle SuperAdminille ilman tilaajan tietoja", async () => {
    await f.deleteUser(await f.seedUser({ email: "vanha@taksimikkeli.com", role: "SuperAdmin" }));

    valueOf(await submit()); // spec 009 A2, R7

    const [order] = f.uow.rideOrders.all();
    expect(f.emails.sent.map((e) => e.to).sort()).toEqual([arto, mikko].map((u) => u.email.value));
    expect(f.emails.sent[0]).toEqual({
      kind: "NewRideOrder",
      to: expect.any(String),
      rideOrderId: order?.id,
      pickupTime: INPUT.pickupTime,
      passengers: 2,
      device: "Mozilla/5.0",
      ipAddress: "203.0.113.7",
    });
  });

  it("tallentuu, vaikka sähköposti epäonnistuu, eikä lokiin mene tilaajan tietoja", async () => {
    f.emails.failing = true;

    expect(codeOf(await submit())).toBe("OK"); // spec 009 A9
    expect(f.uow.rideOrders.all()).toHaveLength(1);
    expect(f.logger.lines.length).toBeGreaterThan(0);
    expect(f.logger.text()).not.toMatch(/Anna|0401234567|anna@|Hallituskatu|203\.0\.113/); // kielto 9
  });

  it.each([
    [{ passengers: 7 }, "OK"], // spec 009 A13
    [{ passengers: 0 }, "PASSENGERS_OUT_OF_RANGE"], // spec 009 H5
    [{ passengers: 8 }, "PASSENGERS_OUT_OF_RANGE"],
    [{ passengers: 2.5 }, "PASSENGERS_OUT_OF_RANGE"],
    [{ consent: false }, "CONSENT_REQUIRED"], // spec 009 H9
    [{ pickupTime: at("14:00") }, "OK"],
    [{ pickupTime: at("13:59") }, "PICKUP_TIME_OUT_OF_RANGE"], // spec 009 H4
    [{ pickupTime: new Date("2027-04-04T12:00:00+03:00") }, "OK"], // kesäaika on alkanut
    [{ pickupTime: new Date("2027-04-04T12:01:00+03:00") }, "PICKUP_TIME_OUT_OF_RANGE"],
  ])("tarkistaa rajat (tapaus %#)", async (overrides, code) => {
    expect(codeOf(await submit(overrides))).toBe(code);
    expect(f.uow.rideOrders.all()).toHaveLength(code === "OK" ? 1 : 0);
    expect(f.emails.sent).toHaveLength(code === "OK" ? 2 : 0);
  });

  it("toivottu auto rajaa henkilömäärän, ja huollossa oleva laskee enimmäismäärän", async () => {
    expect(codeOf(await submit({ requestedVehicleId: caddy, passengers: 6 }))).toBe("OK"); // spec 009 A3
    expect(await submit({ requestedVehicleId: mercedes, passengers: 5 })).toMatchObject({
      error: { code: "PASSENGERS_EXCEED_VEHICLE", details: { max: 4 } },
    }); // spec 009 H6

    await setStatus(caddy, "InService");
    expect(await submit({ passengers: 5 })).toMatchObject({
      error: { code: "PASSENGERS_OUT_OF_RANGE", details: { max: 4 } },
    }); // spec 009 A4, R3
    expect(codeOf(await submit({ requestedVehicleId: caddy }))).toBe("VEHICLE_NOT_AVAILABLE"); // spec 009 H7
  });

  it("hylkää poistetun ja tuntemattoman toivotun auton", async () => {
    await new DeleteVehicle(f.deps).execute({ currentUser: f.actor(mikko), vehicleId: caddy });

    for (const requestedVehicleId of [caddy, "tuntematon"]) {
      expect(codeOf(await submit({ requestedVehicleId }))).toBe("VEHICLE_NOT_AVAILABLE"); // spec 009 H7
    }
  });

  it("hylkää, kun yksikään auto ei ole käytössä", async () => {
    await setStatus(caddy, "InService");
    await setStatus(mercedes, "InService");

    expect(codeOf(await submit())).toBe("NO_VEHICLES_AVAILABLE"); // spec 009 H8
    expect(valueOf(await new GetRideOrderOptions(f.deps).execute())).toMatchObject({
      canOrder: false,
      vehicles: [],
    }); // spec 009 O6
  });

  it("rajaa tilaukset osoitteen ja liukuvan tunnin mukaan", async () => {
    await start(testSettings({ rideOrdersPerIpPerHour: 2 }));
    await submit();
    f.clock.advanceMinutes(10);
    await submit();
    f.clock.advanceMinutes(10);

    expect(await submit()).toMatchObject({
      error: { code: "TOO_MANY_RIDE_ORDERS", details: { retryAfterSeconds: 40 * 60 } },
    }); // spec 009 H10, R6
    expect(codeOf(await submit({ ipAddress: "203.0.113.8" }))).toBe("OK");
    f.clock.advanceMinutes(40);
    expect(codeOf(await submit())).toBe("OK");
  });
});

describe("AcceptRideOrder ja RejectRideOrder", () => {
  it("lähettää päätöksen tilaajalle lomakkeen kielellä", async () => {
    const id = await orderId({ language: "en" });

    const result = valueOf(await accept(id, "Hinta noin 35 €")); // spec 009 A6

    expect(result).toMatchObject({
      emailSent: true,
      rideOrder: {
        status: "Accepted",
        decidedByName: "Mikko",
        decidedAt: at("12:00"),
        responseSentAt: at("12:00"),
        message: "Hinta noin 35 €",
        canAccept: false,
        canReject: false,
      },
    });
    expect(f.emails.sent).toEqual([
      {
        kind: "RideOrderAccepted",
        to: "anna@example.com",
        language: "en",
        pickupTime: INPUT.pickupTime,
        pickupAddress: "Hallituskatu 1",
        destination: "Lentokenttä",
        message: "Hinta noin 35 €",
      },
    ]);
  });

  it("päätös säilyy, vaikka sähköposti epäonnistuu", async () => {
    const id = await orderId();
    f.emails.failing = true;

    const result = valueOf(await accept(id)); // spec 009 A10, R12

    expect(result).toMatchObject({
      emailSent: false,
      rideOrder: { status: "Accepted", phone: "0401234567" },
    });
    expect(f.uow.rideOrders.all()[0]?.responseSentAt).toBeNull();
    expect(f.logger.text()).not.toMatch(/Anna|0401234567|anna@/);
  });

  it("toinen päätös hylätään, eikä toista sähköpostia lähde", async () => {
    const id = await orderId();
    valueOf(await reject(id)); // spec 009 A7

    expect(codeOf(await accept(id, undefined, arto))).toBe("RIDE_ORDER_ALREADY_DECIDED"); // spec 009 H14
    expect(f.emails.sent.map((e) => e.kind)).toEqual(["RideOrderRejected"]);
  });

  it("mennyttä noutoaikaa ei voi hyväksyä, mutta voi hylätä", async () => {
    const id = await orderId();
    f.clock.set("2027-01-05T09:00:00+02:00");

    expect(codeOf(await accept(id))).toBe("PICKUP_TIME_PASSED"); // spec 009 H18
    expect(codeOf(await reject(id))).toBe("OK"); // spec 009 A15
  });

  it("työntekijä ei näe eikä päätä, tuntematon hylätään", async () => {
    const id = await orderId();
    const currentUser = f.actor(matti);

    const results = [
      await new ListRideOrders(f.deps).execute({ currentUser }),
      await new GetRideOrder(f.deps).execute({ currentUser, rideOrderId: id }),
      await accept(id, undefined, matti),
      await reject(id, matti),
    ];
    expect(results.map(codeOf)).toEqual(Array(4).fill("FORBIDDEN")); // spec 009 H12, R8
    expect(codeOf(await accept("tuntematon"))).toBe("RIDE_ORDER_NOT_FOUND"); // spec 009 H17
    expect(f.emails.sent).toEqual([]);
  });
});

describe("ListRideOrders", () => {
  it("ensin Uudet noutoajan mukaan, sitten käsitellyt uusin päätös ensin", async () => {
    const wednesday = await orderId({ pickupTime: at("08:00", "2027-01-06") });
    const first = await orderId();
    const second = await orderId();
    const tuesday = await orderId();
    await accept(first);
    f.clock.advanceMinutes(5);
    await reject(second);

    const orders = valueOf(
      await new ListRideOrders(f.deps).execute({ currentUser: f.actor(mikko) }),
    ); // spec 009 A11, O8

    expect(orders.map((o) => o.id)).toEqual([tuesday, wednesday, second, first]);
    expect(orders[0]).toMatchObject({ canAccept: true, canReject: true, pickupTimePassed: false });
  });
});

describe("PurgeOldRideOrders", () => {
  it("poistaa kalenterikuukauden vanhat tilasta riippumatta", async () => {
    f.clock.set("2026-12-04T11:00:00+02:00");
    await accept(await orderId({ pickupTime: at("08:00", "2026-12-05") }));
    f.clock.set("2026-12-04T12:01:00+02:00");
    const kept = await orderId({ pickupTime: at("08:00", "2026-12-05") });
    f.clock.set("2027-01-04T12:00:00+02:00");

    const result = await new PurgeOldRideOrders(f.deps).execute(); // spec 009 A12, R10

    expect(valueOf(result)).toEqual({ deleted: 1 });
    expect(f.uow.rideOrders.all().map((o) => o.id)).toEqual([kept]);
  });
});
