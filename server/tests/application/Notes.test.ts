import { beforeEach, describe, expect, it } from "vitest";
import { CreateNote } from "../../src/application/notes/CreateNote.js";
import { DeleteNote } from "../../src/application/notes/DeleteNote.js";
import { ListNotes } from "../../src/application/notes/ListNotes.js";
import { UpdateNote } from "../../src/application/notes/UpdateNote.js";
import { GetCalendar } from "../../src/application/shifts/GetCalendar.js";
import { DeleteShift } from "../../src/application/shifts/DeleteShift.js";
import { DeleteVehicle } from "../../src/application/vehicles/DeleteVehicle.js";
import { ListVehicles } from "../../src/application/vehicles/ListVehicles.js";
import type { User } from "../../src/domain/users/User.js";
import { codeOf, valueOf } from "./fakes/contentFixture.js";
import { ShiftFixture } from "./fakes/shiftFixture.js";

/** Use caset CreateNote, UpdateNote, DeleteNote ja ListNotes: liitokset (M3, M7) ja oikeudet (M4–M6). */

let f: ShiftFixture;

beforeEach(async () => {
  f = await ShiftFixture.start();
});

const create = (links: object = {}, actor: User = f.matti) =>
  new CreateNote(f.deps).execute({ currentUser: f.actor(actor), content: "Rikki", ...links });
const createId = async (links: object = {}) => valueOf(await create(links)).id;
const update = (noteId: string, actor: User, links: object = {}) =>
  new UpdateNote(f.deps).execute({
    currentUser: f.actor(actor),
    noteId,
    content: "Uusi",
    ...links,
  });
const remove = (noteId: string, actor: User) =>
  new DeleteNote(f.deps).execute({ currentUser: f.actor(actor), noteId });
const list = async (query: object = {}, actor: User = f.liisa) =>
  valueOf(await new ListNotes(f.deps).execute({ currentUser: f.actor(actor), page: 1, ...query }));

describe("CreateNote", () => {
  it("kirjoittaja ja luontiaika tulevat palvelimelta", async () => {
    const note = valueOf(await create({ vehicleId: f.caddy, date: "2027-01-05" })); // spec 011 A1, A2, M6

    expect(note).toMatchObject({
      authorName: "Matti Virtanen",
      createdAt: f.clock.now(),
      vehicle: { id: f.caddy, name: "Caddy", isDeleted: false },
      date: "2027-01-05",
    });
  });

  it("hylkää puuttuvan vuoron sekä puuttuvan ja poistetun auton", async () => {
    await new DeleteVehicle(f.deps).execute({
      currentUser: f.actor(f.mikko),
      vehicleId: f.caddy,
    });

    for (const [field, links] of [
      ["shiftId", { shiftId: "tuntematon" }], // spec 011 H3
      ["vehicleId", { vehicleId: "tuntematon" }],
      ["vehicleId", { vehicleId: f.caddy }], // spec 011 H4
    ] as const) {
      expect(await create(links)).toMatchObject({
        error: { code: "REFERENCE_NOT_FOUND", details: { field } },
      });
    }
    expect(f.uow.notes.all()).toEqual([]);
  });
});

describe("UpdateNote ja DeleteNote", () => {
  it("vain kirjoittaja muokkaa, kirjoittaja ja SuperAdmin poistavat", async () => {
    const id = await createId();

    expect(codeOf(await update(id, f.liisa))).toBe("FORBIDDEN"); // spec 011 H5
    expect(codeOf(await update(id, f.mikko))).toBe("FORBIDDEN"); // spec 011 H6
    expect(codeOf(await update(id, f.matti))).toBe("OK"); // spec 011 A7
    expect(codeOf(await remove(id, f.liisa))).toBe("FORBIDDEN"); // spec 011 H5
    expect(codeOf(await remove(id, f.mikko))).toBe("OK"); // spec 011 A9
    expect(codeOf(await remove(await createId(), f.matti))).toBe("OK"); // spec 011 A8
  });

  it("hylkää tuntemattoman muistiinpanon", async () => {
    expect(codeOf(await update("tuntematon", f.matti))).toBe("NOTE_NOT_FOUND"); // spec 011 H8
    expect(codeOf(await remove("tuntematon", f.matti))).toBe("NOTE_NOT_FOUND");
  });

  it("vanha liitos poistettuun autoon säilyy muokatessa, uutta ei saa lisätä", async () => {
    const linked = await createId({ vehicleId: f.caddy });
    const plain = await createId();
    await new DeleteVehicle(f.deps).execute({
      currentUser: f.actor(f.mikko),
      vehicleId: f.caddy,
    });

    expect(codeOf(await update(linked, f.matti, { vehicleId: f.caddy }))).toBe("OK"); // M7
    expect(codeOf(await update(plain, f.matti, { vehicleId: f.caddy }))).toBe(
      "REFERENCE_NOT_FOUND",
    );
  });

  it("vuoron poisto irrottaa muistiinpanon", async () => {
    const shiftId = await f.shiftId();
    await createId({ shiftId, vehicleId: f.caddy });

    await new DeleteShift(f.deps).execute({ currentUser: f.actor(f.mikko), shiftId }); // spec 011 A10, M7

    expect(f.uow.notes.all()).toMatchObject([{ shiftId: null, vehicleId: f.caddy }]);
  });
});

describe("ListNotes", () => {
  it("sivuttaa uusin ensin ja kertoo kutsujan oikeudet", async () => {
    const small = await ShiftFixture.start({ notesPageSize: 2 });
    f = small;
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) {
      f.clock.advanceMinutes(1);
      ids.push(await createId());
    }

    const first = await list({}, f.mikko); // spec 011 A15

    expect(first).toMatchObject({ page: 1, pageSize: 2, total: 3 });
    expect(first.items.map((n) => n.id)).toEqual([ids[2], ids[1]]);
    expect(first.items[0]).toMatchObject({ canEdit: false, canDelete: true }); // spec 011 A6
    expect((await list({ page: 2 }, f.matti)).items).toMatchObject([
      { id: ids[0], canEdit: true, canDelete: true },
    ]);
  });

  it("rajaa autolla ja Suomen päivillä", async () => {
    f.clock.set("2027-01-05T00:30:00+02:00"); // UTC:nä 4.1.
    const night = await createId();
    f.clock.set("2027-01-07T12:00:00+02:00");
    const linked = await createId({ vehicleId: f.caddy, date: "2027-01-05" });
    const ids = async (query: object) => (await list(query)).items.map((n) => n.id);

    expect(await ids({ from: "2027-01-05", to: "2027-01-05" })).toEqual([linked, night]); // spec 011 O5, O9
    expect(await ids({ from: "2027-01-04", to: "2027-01-04" })).toEqual([]);
    expect(await ids({ vehicleId: f.caddy })).toEqual([linked]);
  });
});

describe("ListVehicles", () => {
  it("sisältää autoon liitetyt muistiinpanot", async () => {
    await createId({ vehicleId: f.caddy }); // spec 011 A2, A94

    const vehicles = valueOf(
      await new ListVehicles(f.deps).execute({ currentUser: f.actor(f.matti) }),
    );

    expect(vehicles.map((v) => [v.name, v.notes.length])).toEqual([
      ["Caddy", 1],
      ["Mercedes", 0],
    ]);
  });
});

describe("GetCalendar", () => {
  it("sisältää vuorojen ja päivien muistiinpanot", async () => {
    const shiftId = await f.shiftId();
    const note = (content: string, link: object) =>
      new CreateNote(f.deps).execute({ currentUser: f.actor(f.matti), content, ...link });
    await note("Hae avaimet", { shiftId });
    await note("Katu suljettu", { date: "2027-01-05" });
    await note("Ei kuulu välille", { date: "2027-01-06" });

    const body = valueOf(
      await new GetCalendar(f.deps).execute({
        currentUser: f.actor(f.matti),
        from: "2027-01-04",
        to: "2027-01-05",
      }),
    ); // spec 005 A11, 011 O4

    expect(body.shifts[0]?.notes).toMatchObject([{ content: "Hae avaimet" }]);
    expect(body.dayNotes).toMatchObject([
      { date: "2027-01-05", notes: [{ content: "Katu suljettu" }] },
    ]);
  });
});
