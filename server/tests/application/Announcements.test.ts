import { beforeEach, describe, expect, it } from "vitest";
import { CreateAnnouncement } from "../../src/application/announcements/CreateAnnouncement.js";
import { DeleteAnnouncement } from "../../src/application/announcements/DeleteAnnouncement.js";
import { ListAnnouncements } from "../../src/application/announcements/ListAnnouncements.js";
import { UpdateAnnouncement } from "../../src/application/announcements/UpdateAnnouncement.js";
import { GetFrontPage } from "../../src/application/site/GetFrontPage.js";
import type { User } from "../../src/domain/users/User.js";
import { at, codeOf, ContentFixture, valueOf } from "./fakes/contentFixture.js";
import { testSettings } from "./fakes/testSettings.js";

/** Ilmoitusten use caset: oikeus (I3), kirjoittaja (I5) ja etusivun lista (I4). */

let f: ContentFixture;
let mikko: User;
let matti: User;

async function start(settings = testSettings()) {
  f = new ContentFixture("2027-01-04T12:00:00+02:00", settings);
  ({ mikko, matti } = await f.seedStaff());
}

beforeEach(() => start());

const input = (fi: string, overrides: object = {}) => ({
  title: { fi },
  content: { fi: "Sisältö" },
  ...overrides,
});
const create = (fi: string, overrides: object = {}, actor = mikko) =>
  new CreateAnnouncement(f.deps).execute({ currentUser: f.actor(actor), ...input(fi, overrides) });
const update = (announcementId: string, overrides: object = {}, actor = mikko) =>
  new UpdateAnnouncement(f.deps).execute({
    currentUser: f.actor(actor),
    announcementId,
    ...input("Uusi"),
    visibleFrom: at("12:00"),
    visibleUntil: null,
    ...overrides,
  });
const remove = (announcementId: string, actor = mikko) =>
  new DeleteAnnouncement(f.deps).execute({ currentUser: f.actor(actor), announcementId });
const list = (actor = mikko) =>
  new ListAnnouncements(f.deps).execute({ currentUser: f.actor(actor) });
const onHomePage = async () =>
  valueOf(await new GetFrontPage(f.deps).execute({ lang: "fi" })).announcements.map(
    (a) => a.title.text,
  );

describe("CreateAnnouncement", () => {
  it("oletuksena näkyy heti ja kunnes poistetaan", async () => {
    const created = valueOf(await create("Joulu")); // spec 008 A1, O1

    expect(created).toMatchObject({
      visibleFrom: at("12:00"),
      visibleUntil: null,
      status: "Active",
      authorName: "Mikko",
      createdAt: at("12:00"),
    });
    expect(await onHomePage()).toEqual(["Joulu"]);
  });
});

describe("UpdateAnnouncement ja DeleteAnnouncement", () => {
  it("muokkaus säilyttää kirjoittajan ja luontiajan", async () => {
    const arto = await f.seedUser({
      email: "arto@taksimikkeli.com",
      role: "SuperAdmin",
      name: "Arto",
    });
    const { id } = valueOf(await create("Joulu"));
    f.clock.set("2027-01-04T13:00:00+02:00");

    const updated = valueOf(await update(id, {}, arto)); // spec 008 A5, I5

    expect(updated).toMatchObject({
      authorName: "Mikko",
      createdAt: at("12:00"),
      editedAt: at("13:00"),
    });
  });

  it("poisto on lopullinen, tuntematon hylätään", async () => {
    const { id } = valueOf(await create("Joulu"));

    expect(codeOf(await remove(id))).toBe("OK"); // spec 008 A7
    expect(valueOf(await list())).toEqual([]);
    expect(codeOf(await remove(id))).toBe("ANNOUNCEMENT_NOT_FOUND"); // spec 008 H7
    expect(codeOf(await update(id))).toBe("ANNOUNCEMENT_NOT_FOUND");
  });

  it("työntekijä ei voi mitään", async () => {
    const { id } = valueOf(await create("Joulu"));

    const results = [
      await list(matti),
      await create("X", {}, matti),
      await update(id, {}, matti),
      await remove(id, matti),
    ];
    expect(results.map(codeOf)).toEqual(Array(4).fill("FORBIDDEN")); // spec 008 H1, I3
  });
});

describe("etusivun ilmoitukset", () => {
  it("vain voimassa olevat uusin ensin, enintään asetuksen verran", async () => {
    await start(testSettings({ announcementsOnHomePage: 2 }));
    await create("Vanhin", { visibleFrom: at("08:00") });
    await create("Keski", { visibleFrom: at("09:00") });
    await create("Uusin", { visibleFrom: at("10:00") });
    await create("Tuleva", { visibleFrom: at("12:01") });
    await create("Vanhentunut", { visibleFrom: at("11:00"), visibleUntil: at("12:00") });

    expect(await onHomePage()).toEqual(["Uusin", "Keski"]); // spec 008 A3, H8, I4
    expect(valueOf(await list()).map((a) => [a.title.fi, a.status])).toEqual([
      ["Tuleva", "Upcoming"],
      ["Vanhentunut", "Expired"],
      ["Uusin", "Active"],
      ["Keski", "Active"],
      ["Vanhin", "Active"],
    ]); // spec 008 A8
  });

  it("samalla alkamisajalla myöhemmin luotu on ensin", async () => {
    for (const title of ["Eka", "Toka"]) {
      f.clock.advanceMinutes(1);
      await create(title, { visibleFrom: at("08:00") });
    }

    expect(await onHomePage()).toEqual(["Toka", "Eka"]); // spec 008 O3
  });
});
