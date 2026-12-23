import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeApi } from "../support/fakeApi";
import { MATTI, publicSite, signedIn } from "../support/fixtures";
import { location, openApp } from "../support/renderApp";

/** Navigaatio, kielen vaihto ja alatunniste (010 A1, A2, A5, A8, A14, A16–A19). */

let api: FakeApi;
beforeEach(() => {
  api = publicSite(new FakeApi()).install();
});
afterEach(() => api.uninstall());

const nav = async () => within(await screen.findByRole("navigation", { name: /päävalikko|main/i }));
const footer = async () => within(await screen.findByRole("contentinfo"));

describe("päävalikko", () => {
  it("linkit ovat järjestyksessä, ja palvelut ovat Palvelut-valikossa", async () => {
    await openApp("/blogi"); // spec 010 A1
    const links = (await nav()).getAllByRole("link", { hidden: true });

    const hrefs = links.map((l) => l.getAttribute("href"));
    const expected = [
      "/palvelut/perus-taksipalvelu",
      "/palvelut/kela-kyydit",
      "/#kalusto", // spec 010 A19
      "/blogi",
      "/tilaa-kyyti",
      "/#yhteystiedot",
      "/en/blogi",
      "tel:+358405118663",
    ];
    expect(hrefs.filter((h) => expected.includes(h ?? ""))).toEqual(expected);
    expect(hrefs[0]).toBe("/");
    expect((await nav()).queryByRole("link", { name: /kirjaudu|henkilökunta/i })).toBeNull(); // spec 010 A18
    expect((await nav()).queryByRole("link", { name: "Hallinta" })).toBeNull();
  });

  it("soittopainike näkyy, vaikka valikko on kiinni", async () => {
    await openApp("/"); // spec 010 A2

    const menu = await screen.findByRole("button", { name: "Valikko" });
    expect(menu.getAttribute("aria-expanded")).toBe("false");
    const [call] = screen.getAllByRole("link", { name: /040 511 8663/ });
    expect(call?.getAttribute("href")).toBe("tel:+358405118663");
  });

  it("puhelimen valikko sulkeutuu, kun linkki valitaan", async () => {
    await openApp("/"); // spec 010 A16
    const menu = await screen.findByRole("button", { name: "Valikko" });
    fireEvent.click(menu);
    expect(menu.getAttribute("aria-expanded")).toBe("true");

    fireEvent.click((await nav()).getByRole("link", { name: "Kela-kyydit", hidden: true }));

    await waitFor(() => expect(location()).toBe("/palvelut/kela-kyydit"));
    expect(
      (await screen.findByRole("button", { name: "Valikko" })).getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("kirjautuneella on lisäksi Hallinta", async () => {
    signedIn(api, MATTI);
    await openApp("/"); // spec 010 A17

    const link = await screen.findByRole("link", { name: "Hallinta" });
    expect(link.getAttribute("href")).toBe("/hallinta");
  });
});

describe("kielen vaihto", () => {
  it.each([
    ["/palvelut/kela-kyydit", "EN", "/en/palvelut/kela-kyydit"], // spec 010 A5
    ["/en/blogi", "FI", "/blogi"], // spec 010 A8
    ["/", "EN", "/en"],
    ["/en/blogi/uusi-mersu-kalustoon", "FI", "/blogi/uusi-mersu-kalustoon"],
  ])("%s, %s → %s", async (from, button, to) => {
    await openApp(from);

    fireEvent.click(await screen.findByRole("link", { name: new RegExp(`^${button}`) }));

    await waitFor(() => expect(location()).toBe(to));
  });

  it("vaihtaa palvelun ja kiinteät tekstit", async () => {
    await openApp("/palvelut/kela-kyydit"); // spec 010 A5

    fireEvent.click(await screen.findByRole("link", { name: /^EN/ }));

    await screen.findByRole("heading", { level: 1, name: "Kela rides" });
    // Tilaa kyyti pysyy samalla kielellä (spec 010 A14)
    const links = await screen.findAllByRole("link", { name: "Book a ride" });
    expect(links[0]?.getAttribute("href")).toBe("/en/tilaa-kyyti");
  });
});

describe("alatunniste", () => {
  it("henkilökunnan kirjautuminen ja tietosuojaseloste", async () => {
    await openApp("/");

    const link = (name: string) => async () =>
      (await footer()).getByRole("link", { name }).getAttribute("href");
    expect(await link("Henkilökunta")()).toBe("/kirjaudu"); // spec 010 A18
    expect(await link("Tietosuojaseloste")()).toBe("/tietosuoja");
  });
});
