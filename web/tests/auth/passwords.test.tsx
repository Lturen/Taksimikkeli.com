import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { apiError, FakeApi } from "../support/fakeApi";
import { authResult, MATTI, MIKKO, publicSite, signedIn } from "../support/fixtures";
import { openApp } from "../support/renderApp";

/** Salasanan pituus tarkistetaan vain lomakkeella ennen tiivistystä (K3; 003 H7), ja arvo lähtee tiivisteenä (K3b). */

const HASH = /^[0-9a-f]{64}$/;
const matti = {
  ...MATTI,
  createdAt: "2027-01-01T12:00:00+02:00",
  canEdit: true,
  canDelete: true,
};

let api: FakeApi;
beforeEach(() => {
  api = signedIn(publicSite(new FakeApi()), MIKKO).install();
  api.on("GET /api/users", { body: [matti] });
});
afterEach(() => api.uninstall());

const type = (scope: ReturnType<typeof within> | typeof screen, label: string, value: string) =>
  fireEvent.change(scope.getByLabelText(label), { target: { value } });

/** Lomake, jonka lähetyspainike on `button`. */
const formOf = (button: HTMLElement) => within(button.closest("form") as HTMLElement);

const cases = [
  {
    name: "työntekijän lisäys",
    route: "POST /api/users",
    field: "password",
    async fill(password: string) {
      await openApp("/hallinta/kayttajat");
      fireEvent.click(await screen.findByRole("button", { name: "Lisää työntekijä" }));
      const save = await screen.findByRole("button", { name: "Tallenna" });
      const form = formOf(save);
      type(form, "Nimi", "Liisa Laine");
      type(form, "Sähköposti", "liisa@taksimikkeli.com");
      type(form, "Salasana", password);
      fireEvent.click(save);
    },
  },
  {
    name: "työntekijän salasanan asetus",
    route: "PUT /api/users/matti/password",
    field: "newPassword",
    async fill(password: string) {
      await openApp("/hallinta/kayttajat");
      fireEvent.click(await screen.findByRole("button", { name: /Aseta salasana/ }));
      const save = await screen.findByRole("button", { name: "Tallenna" });
      type(formOf(save), "Uusi salasana", password);
      fireEvent.click(save);
    },
  },
  {
    name: "oman salasanan vaihto",
    route: "PUT /api/me/password",
    field: "newPassword",
    async fill(password: string) {
      await openApp("/hallinta/oma-tili");
      const save = await screen.findByRole("button", { name: "Vaihda salasana" });
      type(formOf(save), "Nykyinen salasana", "Taksi-2026");
      type(formOf(save), "Uusi salasana", password);
      fireEvent.click(save);
    },
  },
];

describe.each(cases)("$name", ({ route, field, fill }) => {
  it.each([7, 129])("%i merkkiä hylätään ennen lähetystä", async (length) => {
    await fill("a".repeat(length)); // spec 003 H7

    expect(await screen.findByText(/8–128 merkkiä/)).toBeTruthy();
    expect(api.sent(route)).toEqual([]);
  });

  it.each([8, 128])("%i merkkiä lähtee tiivisteenä", async (length) => {
    const password = "a".repeat(length);
    api.on(route, { body: route.includes("/me/") ? authResult(MIKKO) : matti });

    await fill(password); // spec 003 A9

    await waitFor(() => expect(api.sent(route)).toHaveLength(1));
    const body = api.sent(route)[0]?.body as Record<string, string>;
    expect(body[field]).toMatch(HASH);
    expect(JSON.stringify(body)).not.toContain(password);
  });
});

describe("oma tili", () => {
  it("väärä nykyinen salasana näytetään käännettynä", async () => {
    api.on("PUT /api/me/password", apiError(422, "WRONG_CURRENT_PASSWORD"));

    await cases[2]?.fill("Uusi-salasana"); // spec 003 H12

    expect((await screen.findByRole("alert")).textContent).toMatch(/nykyinen salasana/i);
    expect(document.body.textContent).not.toContain("PALVELIMEN VIESTI");
  });

  it("sähköpostin vaihto on vain SuperAdminilla", async () => {
    signedIn(api, MATTI);
    await openApp("/hallinta/oma-tili"); // spec 003 H23, K13

    await screen.findByRole("button", { name: "Vaihda salasana" });
    expect(screen.queryByRole("button", { name: "Vaihda sähköposti" })).toBeNull();
  });
});
