import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiError, FakeApi, type ApiResponse } from "../support/fakeApi";
import { MIKKO, publicSite, RIDE_ORDER, signedIn } from "../support/fixtures";
import { openApp } from "../support/renderApp";

/** Kyytitilauslomake ja tilauksen käsittely (009; ui.md, Kyytitilauslomake ja Kyytitilauksen käsittely). */

let api: FakeApi;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-04T12:00:00+02:00") });
  api = publicSite(new FakeApi()).install();
});
afterEach(() => {
  api.uninstall();
  vi.useRealTimers();
});

describe("kyytitilauslomake", () => {
  const FIELDS = {
    Nimi: "Anna Asiakas",
    Puhelin: "0401234567",
    Sähköposti: "anna@example.com",
    "Nouto-osoite": "Hallituskatu 1",
    Määränpää: "Lentokenttä",
    Päivä: "2027-01-05",
    Kellonaika: "08:00",
    Henkilömäärä: "2",
  };
  async function fill(path = "/tilaa-kyyti") {
    await openApp(path);
    await screen.findByRole("button", { name: "Lähetä tilaus" });
    for (const [label, value] of Object.entries(FIELDS)) {
      fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
    }
    fireEvent.click(screen.getByRole("checkbox"));
  }
  const send = () => fireEvent.click(screen.getByRole("button", { name: "Lähetä tilaus" }));

  it("lähettää kentät suoraan API:lle ja näyttää kuittauksen", async () => {
    api.on("POST /api/ride-orders", { status: 201, body: { status: "New" } });
    await fill();

    send(); // spec 009 A1, O7

    await screen.findByText(/vastaanotettu/i);
    expect(screen.queryByRole("button", { name: "Lähetä tilaus" })).toBeNull();
    const body = api.sent("POST /api/ride-orders")[0]?.body as Record<string, unknown>;
    expect(body).toMatchObject({
      name: "Anna Asiakas",
      phone: "0401234567",
      email: "anna@example.com",
      pickupAddress: "Hallituskatu 1",
      destination: "Lentokenttä",
      passengers: 2,
      consent: true,
      language: "fi",
    });
    // Klo 8 Suomen aikaa, vaikka kävijän kone on toisella aikavyöhykkeellä (009 O2).
    expect(new Date(String(body["pickupTime"])).toISOString()).toBe("2027-01-05T06:00:00.000Z");
    expect(body["vehicleId"] ?? null).toBeNull();
  });

  it("toivottu auto on oletuksena Ei toivetta, ja listalla ovat paikat ja autonumero", async () => {
    await openApp("/tilaa-kyyti"); // spec 009 A3, O5

    const select = await screen.findByLabelText<HTMLSelectElement>(/^Toivottu auto/);
    expect(select.selectedOptions[0]?.textContent).toBe("Ei toivetta");
    expect(select.textContent).toMatch(/VW Caddy Maxi.*7.*13001/);
  });

  it("lomakkeen kieli on sivun kieli", async () => {
    await openApp("/en/tilaa-kyyti");

    await screen.findByRole("button", { name: "Send request" }); // spec 010 A14
    expect(screen.getByRole("link", { name: /privacy/i, hidden: false })).toBeTruthy();
  });

  it("painike on estetty lähetyksen ajan", async () => {
    let release = (_: ApiResponse) => undefined as void;
    api.on("POST /api/ride-orders", () => new Promise<ApiResponse>((r) => (release = r)));
    await fill();

    send();

    await waitFor(() => expect(api.sent("POST /api/ride-orders")).toHaveLength(1));
    const button = screen.getByRole<HTMLButtonElement>("button", { name: /lähet/i });
    expect(button.disabled).toBe(true); // ui.md: tilaus ei lähde kahdesti
    release({ status: 201, body: { status: "New" } });
    await screen.findByText(/vastaanotettu/i);
  });

  it.each([
    [422, "PICKUP_TIME_OUT_OF_RANGE", undefined, /2 tun/], // spec 009 H4
    [422, "PASSENGERS_EXCEED_VEHICLE", { max: 4 }, /4/], // spec 009 H6
    [429, "TOO_MANY_RIDE_ORDERS", { retryAfterSeconds: 2400 }, /myöhemmin|soita/i], // spec 009 H10
    [422, "FIELD_INVALID", { field: "phone", reason: "format" }, /puhelin/i], // spec 009 H3
  ])("%i %s näytetään käännettynä, ja kentät säilyvät", async (status, code, details, text) => {
    api.on("POST /api/ride-orders", apiError(status, code, details));
    await fill();

    send();

    expect((await screen.findByRole("alert")).textContent).toMatch(text);
    expect(document.body.textContent).not.toContain("PALVELIMEN VIESTI");
    expect(screen.getByLabelText<HTMLInputElement>(/^Nimi/).value).toBe("Anna Asiakas");
  });
});

describe("tilauksen käsittely", () => {
  const ACCEPT = "POST /api/ride-orders/order-1/accept";
  const REJECT = "POST /api/ride-orders/order-1/reject";
  const open = async (order: object = RIDE_ORDER) => {
    signedIn(api, MIKKO).on("GET /api/ride-orders/order-1", { body: order });
    await openApp("/hallinta/kyytitilaukset/order-1");
    await screen.findByText("Anna Asiakas");
  };
  const decided = (overrides: object = {}) => ({
    ...RIDE_ORDER,
    status: "Accepted",
    decidedByName: "Mikko Muttilainen",
    decidedAt: "2027-01-04T12:00:00+02:00",
    canAccept: false,
    canReject: false,
    ...overrides,
  });

  it("näyttää tiedot, ajan Suomen aikana ja HTML:n tekstinä", async () => {
    await open();

    expect(document.body.textContent).toContain("ti 5.1.2027 klo 14.30"); // ui.md, Kielet
    expect(screen.getByText("<b>Kiire</b>")).toBeTruthy(); // spec 009 A14
  });

  it("hyväksyntä vaatii vahvistuksen, jossa voi kirjoittaa viestin", async () => {
    api.on(ACCEPT, { body: { rideOrder: decided(), emailSent: true } });
    await open();

    fireEvent.click(screen.getByRole("button", { name: "Hyväksy" })); // spec 009 A6, R13
    const dialog = within(await screen.findByRole("dialog"));
    expect(api.sent(ACCEPT)).toEqual([]);
    fireEvent.change(dialog.getByLabelText(/Viesti/), { target: { value: "Hinta noin 35 €" } });
    fireEvent.click(dialog.getByRole("button", { name: "Hyväksy" }));

    await waitFor(() => expect(api.sent(ACCEPT)[0]?.body).toEqual({ message: "Hinta noin 35 €" }));
    await screen.findByText("Hyväksytty");
    expect(screen.queryByRole("button", { name: "Hylkää" })).toBeNull();
  });

  it("epäonnistunut sähköposti kehottaa soittamaan tilaajalle", async () => {
    api.on(REJECT, { body: { rideOrder: decided({ status: "Rejected" }), emailSent: false } });
    await open();

    fireEvent.click(screen.getByRole("button", { name: "Hylkää" }));
    const dialog = within(await screen.findByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Hylkää" }));

    const alert = within(await screen.findByRole("alert")); // spec 009 A10, R12
    const link = alert.getByRole("link", { name: "0401234567" });
    expect(link.getAttribute("href")).toBe("tel:0401234567");
  });

  it("mennyt noutoaika: varoitus ja vain hylkäys", async () => {
    await open({ ...RIDE_ORDER, pickupTimePassed: true, canAccept: false }); // spec 009 A15

    expect(screen.getByText(/noutoaika on mennyt/i)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Hyväksy" })).toBeNull();
    expect(screen.getByRole("button", { name: "Hylkää" })).toBeTruthy();
  });

  it("toinen ehti päättää ensin", async () => {
    api.on(ACCEPT, apiError(409, "RIDE_ORDER_ALREADY_DECIDED"));
    await open();

    fireEvent.click(screen.getByRole("button", { name: "Hyväksy" }));
    const dialog = within(await screen.findByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "Hyväksy" }));

    expect((await screen.findByRole("alert")).textContent).toMatch(/jo käsitelty/i); // spec 009 H15
  });
});
