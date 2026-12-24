import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiError, FakeApi } from "../support/fakeApi";
import {
  ADMIN_ANNOUNCEMENT,
  ADMIN_POST,
  ADMIN_SERVICE,
  MATTI,
  MIKKO,
  NOTE,
  page,
  publicSite,
  RIDE_ORDER,
  SHIFT,
  signedIn,
  signedOut,
  VEHICLE,
} from "../support/fixtures";
import { location, openApp } from "../support/renderApp";

/** Hallintasivut: tilat (lataus, tyhjä, virhe, onnistunut), roolit ja liput (ui.md, Tilat ja Hallinta). */

const calendar = (shifts: object[], dayNotes: object[] = []) => ({
  from: "2027-01-04",
  to: "2027-01-10",
  shifts,
  dayNotes,
});
const user = { ...MATTI, createdAt: "2027-01-01T12:00:00+02:00", canEdit: true, canDelete: true };

interface PageCase {
  path: string;
  route: string;
  success: unknown;
  shows: RegExp;
  empty: unknown;
  emptyText: RegExp;
  superAdminOnly: boolean;
}

const PAGES: PageCase[] = [
  {
    path: "/hallinta",
    route: "GET /api/calendar",
    success: calendar([SHIFT]),
    shows: /Matti Virtanen/,
    empty: calendar([]),
    emptyText: /ei vuoroja/i,
    superAdminOnly: false,
  },
  {
    path: "/hallinta/muistiinpanot",
    route: "GET /api/notes",
    success: page([NOTE], 1, 1, 20),
    shows: /Vasen takarengas pehmeä/,
    empty: page([], 0, 1, 20),
    emptyText: /ei muistiinpanoja/i,
    superAdminOnly: false,
  },
  {
    path: "/hallinta/autot",
    route: "GET /api/vehicles",
    success: [{ ...VEHICLE, notes: [NOTE] }],
    shows: /ABC-123/,
    empty: [],
    emptyText: /ei autoja/i,
    superAdminOnly: false,
  },
  {
    path: "/hallinta/blogi",
    route: "GET /api/blog-posts",
    success: page([ADMIN_POST]),
    shows: /Uusi Mersu kalustoon!/,
    empty: page([]),
    emptyText: /ei postauksia/i,
    superAdminOnly: false,
  },
  {
    path: "/hallinta/kyytitilaukset",
    route: "GET /api/ride-orders",
    success: [RIDE_ORDER],
    shows: /Anna Asiakas/,
    empty: [],
    emptyText: /ei (uusia )?kyytitilauksia/i,
    superAdminOnly: true,
  },
  {
    path: "/hallinta/palvelut",
    route: "GET /api/services",
    success: [ADMIN_SERVICE],
    shows: /Kela-kyydit/,
    empty: [],
    emptyText: /ei palveluita/i,
    superAdminOnly: true,
  },
  {
    path: "/hallinta/ilmoitukset",
    route: "GET /api/announcements",
    success: [ADMIN_ANNOUNCEMENT],
    shows: /Ajamme joulunakin/,
    empty: [],
    emptyText: /ei ilmoituksia/i,
    superAdminOnly: true,
  },
  {
    path: "/hallinta/kayttajat",
    route: "GET /api/users",
    success: [user],
    shows: /matti@taksimikkeli\.com/,
    empty: [],
    emptyText: /ei työntekijöitä/i,
    superAdminOnly: true,
  },
];

let api: FakeApi;

function serve(cases: PageCase[]) {
  for (const { route, success } of cases) api.on(route, { body: success });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-04T12:00:00+02:00") });
  api = signedIn(publicSite(new FakeApi()), MIKKO).install();
  api.on("GET /api/vehicles/on-duty", {
    body: { at: "2027-01-04T12:00:00+02:00", onDuty: [], inService: [] },
  });
  serve(PAGES);
});
afterEach(() => {
  api.uninstall();
  vi.useRealTimers();
});

const main = async () => within(await screen.findByRole("main"));

describe.each(PAGES)(
  "$path",
  ({ path, route, success, shows, empty, emptyText, superAdminOnly }) => {
    it("näyttää latauksen ja sitten tiedot", async () => {
      let release = () => undefined as void;
      const gate = new Promise<void>((resolve) => (release = resolve));
      api.on(route, async () => {
        await gate;
        return { body: success };
      });
      await openApp(path);

      await screen.findByRole("status"); // latausmerkki
      release();

      expect((await (await main()).findAllByText(shows)).length).toBeGreaterThan(0);
    });

    it("tyhjä lista ei ole virhe", async () => {
      api.on(route, { body: empty });
      await openApp(path);

      await (await main()).findByText(emptyText);
      expect(screen.queryByRole("alert")).toBeNull();
    });

    it("virheen jälkeen voi yrittää uudelleen", async () => {
      api.on(route, apiError(500, "INTERNAL_ERROR"));
      await openApp(path);
      await screen.findByRole("alert");
      expect(document.body.textContent).not.toContain("PALVELIMEN VIESTI");
      api.on(route, { body: success });

      fireEvent.click(screen.getByRole("button", { name: "Yritä uudelleen" }));

      expect((await (await main()).findAllByText(shows)).length).toBeGreaterThan(0);
    });

    it("kirjautumaton ohjataan kirjautumiseen, eikä tietoja haeta", async () => {
      signedOut(api);
      await openApp(path);

      await waitFor(() => expect(location()).toMatch(/^\/kirjaudu/)); // spec 010 H5
      expect(api.sent(route)).toEqual([]);
    });

    it(
      superAdminOnly ? "työntekijä näkee, ettei oikeutta ole" : "työntekijä näkee sivun",
      async () => {
        signedIn(api, MATTI);
        await openApp(path);

        if (superAdminOnly) {
          await screen.findByText(/ei oikeutta/i); // spec 003 H1, 007 H1, 008 H1, 009 H12
          expect(document.body.textContent).not.toMatch(shows);
        } else {
          expect((await (await main()).findAllByText(shows)).length).toBeGreaterThan(0);
        }
      },
    );
  },
);

describe("hallinnan valikko", () => {
  const COMMON = ["Kalenteri", "Muistiinpanot", "Autot", "Blogi", "Oma tili"];
  const SUPER = ["Kyytitilaukset", "Palvelut", "Ilmoitukset", "Käyttäjät"];

  it.each([
    [MATTI, false],
    [MIKKO, true],
  ])("$role näkee vain omat sivunsa", async (current, isSuperAdmin) => {
    signedIn(api, current);
    await openApp("/hallinta");
    await screen.findByRole("link", { name: "Kalenteri" });

    for (const name of COMMON) expect(screen.getByRole("link", { name })).toBeTruthy();
    for (const name of SUPER) {
      expect(screen.queryByRole("link", { name }) !== null, name).toBe(isSuperAdmin);
    }
  });
});

describe("kalenteri", () => {
  it("hakee viikon maanantaista sunnuntaihin ja siirtyy viikolla", async () => {
    await openApp("/hallinta"); // A102
    await (await main()).findAllByText(/Matti Virtanen/);
    const range = () => {
      const query = api.sent("GET /api/calendar").at(-1)?.query;
      return [query?.get("from"), query?.get("to")];
    };
    expect(range()).toEqual(["2027-01-04", "2027-01-10"]);

    fireEvent.click(screen.getByRole("button", { name: /seuraava/i }));

    await waitFor(() => expect(range()).toEqual(["2027-01-11", "2027-01-17"]));
  });

  it("näyttää ajat Suomen aikana, lisätiedon ja huoltovaroituksen", async () => {
    await openApp("/hallinta");
    const text =
      (await (await main()).findAllByText(/Matti Virtanen/)) && document.body.textContent;

    expect(text).toMatch(/8[.:]00/);
    expect(text).toMatch(/16[.:]00/);
    expect(text).toContain("Kela-ajo");
    expect(text).toMatch(/huollossa/i); // spec 005 A14, C4
  });

  it("painikkeet tulevat lipuista, ei kellosta", async () => {
    signedIn(api, MATTI);
    const readOnly = { ...SHIFT, canEdit: false, canDelete: false };
    api.on("GET /api/calendar", { body: calendar([readOnly]) });
    await openApp("/hallinta"); // spec 005 A11
    await (await main()).findAllByText(/Matti Virtanen/);

    for (const name of [/lisää vuoro/i, /muokkaa/i, /poista/i]) {
      expect(screen.queryByRole("button", { name })).toBeNull();
    }
  });
});

describe("palvelut", () => {
  it("siirto alas lähettää koko järjestyksen", async () => {
    const second = {
      ...ADMIN_SERVICE,
      id: "service-2",
      slug: "pitkat-matkat",
      title: { fi: "Pitkät matkat" },
      position: 2,
    };
    api.on("GET /api/services", { body: [ADMIN_SERVICE, second] });
    api.on("PUT /api/services/order", { body: [second, ADMIN_SERVICE] });
    await openApp("/hallinta/palvelut");

    const [down] = await screen.findAllByRole("button", { name: /siirrä alas/i });
    if (!down) throw new Error("Painike puuttuu");
    fireEvent.click(down); // spec 007 A7, O2

    await waitFor(() =>
      expect(api.sent("PUT /api/services/order")[0]?.body).toEqual({
        serviceIds: ["service-2", "service-1"],
      }),
    );
  });
});

describe("blogin kirjoittaminen", () => {
  it("lähettää data-osan, ja kuvatekstin voi antaa vasta kuvan kanssa", async () => {
    api.on("POST /api/blog-posts", { status: 201, body: ADMIN_POST });
    await openApp("/hallinta/blogi");
    fireEvent.click(await screen.findByRole("button", { name: "Uusi postaus" }));

    const alt = await screen.findByLabelText<HTMLInputElement>("Kuvan kuvausteksti");
    expect(alt.disabled).toBe(true); // B9
    fireEvent.change(screen.getByLabelText("Otsikko"), { target: { value: "Uusi Mersu" } });
    fireEvent.change(screen.getByLabelText("Teksti"), { target: { value: "Sisältö" } });
    const image = new File(["kuva"], "IMG_2041.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByLabelText("Kuva"), { target: { files: [image] } });
    await waitFor(() => expect(alt.disabled).toBe(false));
    fireEvent.click(screen.getByRole("button", { name: "Julkaise" }));

    await waitFor(() => expect(api.sent("POST /api/blog-posts")).toHaveLength(1));
    const form = api.sent("POST /api/blog-posts")[0]?.body as FormData;
    expect(JSON.parse(String(form.get("data")))).toMatchObject({
      title: "Uusi Mersu",
      content: "Sisältö",
      language: "fi",
      showAuthorName: false,
    }); // spec 006 A1, A2, B10, B13
    expect(form.getAll("image")).toHaveLength(1);
  });
});

describe("auton kuva", () => {
  const withImage = {
    ...VEHICLE,
    image: {
      url: "/kuvat/autot/mercedes-benz-e.webp",
      width: 1600,
      height: 1200,
      alt: { fi: "Musta Mersu", en: null },
    },
  };

  async function openForm() {
    api.on("PUT /api/vehicles/auto-mercedes", { body: withImage });
    await openApp("/hallinta/autot");
    fireEvent.click(await screen.findByRole("button", { name: "Muokkaa" }));
    return screen.findByLabelText<HTMLInputElement>("Kuva");
  }
  async function save() {
    fireEvent.click(screen.getByRole("button", { name: "Tallenna" }));
    await waitFor(() => expect(api.sent("PUT /api/vehicles/auto-mercedes")).toHaveLength(1));
    const form = api.sent("PUT /api/vehicles/auto-mercedes")[0]?.body as FormData;
    return { data: JSON.parse(String(form.get("data"))), images: form.getAll("image") };
  }

  it("lähtee auton tietojen mukana", async () => {
    const field = await openForm();
    const file = new File(["kuva"], "IMG_2041.jpg", { type: "image/jpeg" });
    fireEvent.change(field, { target: { files: [file] } });

    const { data, images } = await save(); // spec 004 A11

    expect(data).toEqual({
      name: "Mercedes-Benz E",
      registrationNumber: "ABC-123",
      taxiNumber: "12944",
      seats: 4,
    });
    expect(images).toHaveLength(1);
  });

  it("näkyy listalla, ja sen voi poistaa lomakkeella", async () => {
    api.on("GET /api/vehicles", { body: [withImage] });
    await openForm();
    expect(screen.getByAltText("Musta Mersu").getAttribute("src")).toBe(withImage.image.url);
    fireEvent.click(screen.getByLabelText("Poista nykyinen kuva"));

    const { data, images } = await save(); // spec 004 A12

    expect(data).toMatchObject({ removeImage: true });
    expect(data.imageAlt).toBeUndefined();
    expect(images).toEqual([]);
  });
});

describe("poisto", () => {
  it("kysyy vahvistuksen ennen pyyntöä", async () => {
    api.on("DELETE /api/notes/note-1", { status: 204 });
    await openApp("/hallinta/muistiinpanot");

    fireEvent.click(await screen.findByRole("button", { name: "Poista" })); // ui.md, Saavutettavuus
    const dialog = within(await screen.findByRole("dialog"));
    expect(api.sent("DELETE /api/notes/note-1")).toEqual([]);
    fireEvent.click(dialog.getByRole("button", { name: "Poista" }));

    await waitFor(() => expect(api.sent("DELETE /api/notes/note-1")).toHaveLength(1));
  });
});

describe("hallinnan kieli", () => {
  it("valitaan valikosta, muistetaan laitteella eikä näy osoitteessa", async () => {
    const view = await openApp("/hallinta/autot"); // A100
    fireEvent.click(await screen.findByRole("button", { name: /^EN/ }));
    await screen.findByRole("link", { name: "Vehicles" });
    expect(location()).toBe("/hallinta/autot");
    view.unmount();

    await openApp("/hallinta/autot");
    await screen.findByRole("link", { name: "Vehicles" });
  });
});
