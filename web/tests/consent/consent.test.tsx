import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../support/fakeApi";
import { publicSite } from "../support/fixtures";
import { openApp } from "../support/renderApp";

/** Evästeruutu ja kävijätilastot (010 A10–A13, O8). */

let api: FakeApi;
beforeEach(() => {
  api = publicSite(new FakeApi()).install();
});
afterEach(() => {
  api.uninstall();
  vi.useRealTimers();
});

const analytics = () => document.querySelector('script[src*="googletagmanager.com"]');
const accept = () => screen.findByRole("button", { name: "Hyväksy tilastot" });
const necessary = () => screen.findByRole("button", { name: "Vain välttämättömät" });
const banner = () => screen.queryByRole("button", { name: "Hyväksy tilastot" });

/** Sama kävijä avaa sivuston uudelleen: skriptit nollautuvat, muistettu valinta säilyy. */
async function reopen() {
  cleanup();
  document.head.innerHTML = "";
  await openApp("/");
  await screen.findByRole("heading", { level: 1 });
}

describe("evästeruutu", () => {
  it("näkyy ensimmäisellä käynnillä, eikä tilastoja ladata", async () => {
    await openApp("/"); // spec 010 A10

    await accept();
    await necessary();
    expect(analytics()).toBeNull();
  });

  it("Hyväksy tilastot lataa ne, ja valinta muistetaan", async () => {
    await openApp("/");
    fireEvent.click(await accept()); // spec 010 A11

    await waitFor(() => expect(analytics()?.getAttribute("src")).toContain("G-TEST"));
    expect(banner()).toBeNull();

    await reopen();
    await waitFor(() => expect(analytics()).not.toBeNull());
    expect(banner()).toBeNull();
  });

  it("Vain välttämättömät ei lataa tilastoja, ja valinta muistetaan", async () => {
    await openApp("/");
    fireEvent.click(await necessary()); // spec 010 A12
    await waitFor(() => expect(banner()).toBeNull());

    await reopen();
    expect(banner()).toBeNull();
    expect(analytics()).toBeNull();
  });

  it("valintaa kysytään uudelleen 12 kuukauden kuluttua", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-04T10:00:00Z") });
    await openApp("/");
    fireEvent.click(await accept());
    await waitFor(() => expect(banner()).toBeNull());

    vi.setSystemTime(new Date("2028-01-05T10:00:00Z"));
    await reopen();

    await accept(); // spec 010 A11, CONSENT_MAX_AGE_DAYS
    expect(analytics()).toBeNull();
  });

  it("valinnan voi perua alatunnisteesta", async () => {
    await openApp("/");
    fireEvent.click(await accept());
    await waitFor(() => expect(analytics()).not.toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Evästeasetukset" })); // spec 010 A13
    fireEvent.click(await necessary());

    await reopen();
    expect(analytics()).toBeNull();
    expect(banner()).toBeNull();
  });
});
