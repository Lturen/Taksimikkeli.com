import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { apiError, FakeApi, type ApiRequest } from "../support/fakeApi";
import {
  authResult,
  MATTI,
  MIKKO,
  page,
  publicSite,
  RIDE_ORDER,
  signedIn,
  signedOut,
  VEHICLE,
} from "../support/fixtures";
import { location, openApp } from "../support/renderApp";
import { lockNames } from "../support/setupBrowser";

/** Kirjautuminen ja istunto selaimessa (001 A5, 002 A4 ja A10, 009 A8, 010 H5). */

const TAKSI_2026_SHA256 = "1b7730e0654b2886c49ba1bd34ad3a722142190d86b41b5e01bd74fad1acc8cb";

let api: FakeApi;
beforeEach(() => {
  api = signedOut(publicSite(new FakeApi())).install();
  api
    .on("GET /api/calendar", {
      body: { from: "2027-01-04", to: "2027-01-10", shifts: [], dayNotes: [] },
    })
    .on("GET /api/vehicles/on-duty", {
      body: { at: "2027-01-04T12:00:00+02:00", onDuty: [], inService: [] },
    })
    .on("GET /api/users", { body: [] })
    .on("GET /api/vehicles", { body: [VEHICLE] })
    .on("GET /api/notes", { body: page([]) });
});
afterEach(() => api.uninstall());

async function login() {
  fireEvent.change(await screen.findByLabelText("Sähköposti"), {
    target: { value: "mikko@taksimikkeli.com" },
  });
  fireEvent.change(screen.getByLabelText("Salasana"), { target: { value: "Taksi-2026" } });
  fireEvent.click(screen.getByRole("button", { name: "Kirjaudu" }));
}

/** API, joka hyväksyy vain annetun access-tokenin ja uusii vanhan (002 H3). */
function expiringToken() {
  let valid = "token-1";
  let refreshes = 0;
  signedIn(api, MIKKO);
  api.on("POST /api/auth/refresh", () => {
    refreshes += 1;
    valid = `token-${refreshes}`;
    return { body: authResult(MIKKO, valid) };
  });
  const guarded = (body: unknown) => (request: ApiRequest) =>
    request.headers.get("Authorization") === `Bearer ${valid}`
      ? { body }
      : apiError(401, "TOKEN_EXPIRED");
  api
    .on("GET /api/me", guarded(MIKKO))
    .on("GET /api/vehicles", guarded([VEHICLE]))
    .on("GET /api/notes", guarded(page([])));
  return {
    expire: () => {
      valid = "vanhentunut";
    },
    refreshes: () => refreshes,
  };
}

describe("kirjautuminen", () => {
  it("lähettää salasanan SHA-256-tiivisteenä ja avaa kalenterin", async () => {
    api.on("POST /api/auth/login", () => {
      signedIn(api, MIKKO);
      return { body: authResult(MIKKO) };
    });
    await openApp("/kirjaudu");

    await login();

    await waitFor(() => expect(location()).toBe("/hallinta")); // A101
    const [request] = api.sent("POST /api/auth/login");
    expect(request?.body).toEqual({
      email: "mikko@taksimikkeli.com",
      password: TAKSI_2026_SHA256,
    }); // spec 001 A5, K3b
    expect(JSON.stringify([{ ...localStorage }, { ...sessionStorage }])).not.toContain("token-1"); // kielto 3
  });

  it("näyttää virheen käännöksen, ei palvelimen viestiä", async () => {
    api.on("POST /api/auth/login", apiError(401, "LOGIN_FAILED"));
    await openApp("/kirjaudu");

    await login();

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/sähköposti tai salasana/i); // spec 001 H1
    expect(document.body.textContent).not.toContain("PALVELIMEN VIESTI");
  });

  it("palaa sähköpostin linkin tilaukseen kirjautumisen jälkeen", async () => {
    api.on("GET /api/ride-orders/order-1", { body: RIDE_ORDER });
    api.on("POST /api/auth/login", () => {
      signedIn(api, MIKKO);
      return { body: authResult(MIKKO) };
    });
    await openApp("/hallinta/kyytitilaukset/order-1"); // spec 009 A8, O10

    await waitFor(() => expect(location()).toMatch(/^\/kirjaudu/)); // spec 010 H5
    expect(api.sent("GET /api/ride-orders/order-1")).toEqual([]);
    await login();

    await screen.findByText("Anna Asiakas");
    expect(location()).toBe("/hallinta/kyytitilaukset/order-1");
    expect(api.requests.filter((r) => /accept|reject/.test(r.path))).toEqual([]); // R13
  });

  it("paluuosoite ei voi viedä toiselle sivustolle", async () => {
    api.on("POST /api/auth/login", () => {
      signedIn(api, MIKKO);
      return { body: authResult(MIKKO) };
    });
    for (const parameter of ["paluu", "returnTo", "redirect", "next"]) {
      const view = await openApp(`/kirjaudu?${parameter}=//evil.example/x`);
      await login();
      await waitFor(() => expect(location()).toBe("/hallinta"));
      view.unmount();
      signedOut(api);
    }
  });
});

describe("access-tokenin uusiminen", () => {
  it("vanhentunut token uusitaan, ja pyyntö toistetaan käyttäjän huomaamatta", async () => {
    const token = expiringToken();
    await openApp("/hallinta/autot");
    await screen.findByText("Mercedes-Benz E");
    const before = token.refreshes();
    token.expire();

    fireEvent.click(screen.getByRole("link", { name: "Muistiinpanot" })); // spec 002 A4

    await waitFor(() => expect(location()).toBe("/hallinta/muistiinpanot"));
    await waitFor(() => expect(token.refreshes()).toBe(before + 1));
    await screen.findByText(/ei muistiinpanoja/i);
  });

  it("rinnakkaiset pyynnöt uusivat tokenin kerran ja lukon takana", async () => {
    const token = expiringToken();
    await openApp("/hallinta/autot");
    await screen.findByText("Mercedes-Benz E");
    const before = token.refreshes();
    token.expire();
    const { apiFetch } = (await import("../../app/api/client")) as {
      apiFetch: (path: string) => Promise<unknown>;
    };

    await Promise.all([apiFetch("/api/vehicles"), apiFetch("/api/notes"), apiFetch("/api/me")]); // spec 002 A10, A25

    expect(token.refreshes()).toBe(before + 1);
    expect(new Set(lockNames).size).toBe(1); // sama lukko kaikilla välilehdillä
  });

  it("epäonnistunut uusiminen ohjaa kirjautumiseen", async () => {
    const token = expiringToken();
    await openApp("/hallinta/autot");
    await screen.findByText("Mercedes-Benz E");
    token.expire();
    api.on("POST /api/auth/refresh", apiError(401, "AUTH_REQUIRED"));

    fireEvent.click(screen.getByRole("link", { name: "Muistiinpanot" }));

    await waitFor(() => expect(location()).toMatch(/^\/kirjaudu/)); // ui.md, Istunto vanhentunut
  });
});

describe("uloskirjautuminen", () => {
  it("mitätöi istunnon ja vie pois hallinnasta", async () => {
    signedIn(api, MATTI);
    await openApp("/hallinta/autot");
    await screen.findByText("Mercedes-Benz E");
    api.on("POST /api/auth/logout", () => {
      signedOut(api);
      return { status: 204 };
    });

    fireEvent.click(screen.getByRole("button", { name: "Kirjaudu ulos" })); // J8

    await waitFor(() => expect(location()).not.toMatch(/^\/hallinta/));
    expect(api.sent("POST /api/auth/logout")).toHaveLength(1);
  });
});
