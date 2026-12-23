import { beforeEach, describe, expect, it } from "vitest";
import { CreateService } from "../../src/application/services/CreateService.js";
import { DeleteService } from "../../src/application/services/DeleteService.js";
import { GetServiceBySlug } from "../../src/application/services/GetServiceBySlug.js";
import { ListPublicServices } from "../../src/application/services/ListPublicServices.js";
import { ListServices } from "../../src/application/services/ListServices.js";
import { ReorderServices } from "../../src/application/services/ReorderServices.js";
import { SeedServices } from "../../src/application/services/SeedServices.js";
import { UpdateService } from "../../src/application/services/UpdateService.js";
import type { User } from "../../src/domain/users/User.js";
import { codeOf, ContentFixture, valueOf } from "./fakes/contentFixture.js";
import { imageBytes } from "./fakes/FakeImageStore.js";

/** Palveluiden use caset: oikeus (P2), järjestys ja näkyvyys (P3), uniikkius (P4, P7) ja kuva (P5). */

let f: ContentFixture;
let mikko: User;
let matti: User;

beforeEach(async () => {
  f = new ContentFixture("2027-01-04T12:00:00+02:00");
  ({ mikko, matti } = await f.seedStaff());
});

const input = (fi: string, overrides: object = {}) => ({
  title: { fi },
  description: { fi: "Kuvaus" },
  visible: true,
  ...overrides,
});
const create = (fi: string, overrides: object = {}, actor = mikko) =>
  new CreateService(f.deps).execute({ currentUser: f.actor(actor), ...input(fi, overrides) });
const createId = async (fi: string, overrides: object = {}) =>
  valueOf(await create(fi, overrides)).id;
const update = (serviceId: string, fi: string, overrides: object = {}, actor = mikko) =>
  new UpdateService(f.deps).execute({
    currentUser: f.actor(actor),
    serviceId,
    ...input(fi, overrides),
  });
const reorder = (serviceIds: string[], actor = mikko) =>
  new ReorderServices(f.deps).execute({ currentUser: f.actor(actor), serviceIds });
const remove = (serviceId: string, actor = mikko) =>
  new DeleteService(f.deps).execute({ currentUser: f.actor(actor), serviceId });
const list = (actor = mikko) => new ListServices(f.deps).execute({ currentUser: f.actor(actor) });
const slugs = async () => valueOf(await list()).map((s) => s.slug);
const publicSlugs = async () =>
  valueOf(await new ListPublicServices(f.deps).execute({ lang: "fi" })).map((s) => s.slug);

describe("CreateService", () => {
  it("lisää viimeiseksi, myös poiston jälkeen", async () => {
    const a = await createId("A");
    await create("B");
    await remove(a);

    await create("C"); // spec 007 A1, O1

    expect(await publicSlugs()).toEqual(["b", "c"]);
  });

  it("hylkää saman otsikon, vaikka palvelu on piilotettu", async () => {
    await create("Lentokenttäkyydit", { visible: false });

    expect(codeOf(await create("lentokenttäkyydit"))).toBe("SERVICE_TITLE_TAKEN"); // spec 007 H5, P4
  });

  it("eri otsikko mutta sama tunnus saa numeron", async () => {
    await create("Kela-kyydit");

    expect(valueOf(await create("Kela kyydit")).slug).toBe("kela-kyydit-2"); // spec 007 A16, P7
  });

  it.each(["IMAGE_SAVE_FAILED", "IMAGE_UNREADABLE"] as const)("%s: ei luoda", async (code) => {
    f.images.storeError = code;

    expect(codeOf(await create("A", { image: imageBytes("jpeg") }))).toBe(code); // spec 007 H8
    expect(f.uow.services.all()).toEqual([]);
  });
});

describe("UpdateService", () => {
  it("oma otsikko ei estä, toisen estää", async () => {
    const id = await createId("Kela-kyydit");
    await create("Pitkät matkat");

    expect(codeOf(await update(id, "Kela-kyydit", { description: { fi: "Uusi" } }))).toBe("OK"); // spec 007 A8
    expect(codeOf(await update(id, "PITKÄT MATKAT"))).toBe("SERVICE_TITLE_TAKEN"); // spec 007 H5
  });

  it("vaihdettu kuva saa numeron alkuperäisestä tunnuksesta", async () => {
    const id = await createId("Kela-kyydit", { image: imageBytes("png") });
    expect(f.images.names()).toEqual(["palvelut/kela-kyydit.webp"]); // spec 007 A18

    await update(id, "Kela-taksi Mikkeli", { image: imageBytes("jpeg") });

    expect(f.images.names()).toEqual(["palvelut/kela-kyydit-2.webp"]); // spec 007 A19, B7
  });

  it("piilotus säilyttää paikan", async () => {
    await create("A");
    const id = await createId("B");
    await create("C");

    await update(id, "B", { visible: false });
    expect(await publicSlugs()).toEqual(["a", "c"]); // spec 007 A6, P3
    await update(id, "B");
    expect(await publicSlugs()).toEqual(["a", "b", "c"]);
  });
});

describe("ReorderServices", () => {
  it("vaihtaa järjestyksen ja hylkää virheellisen listan", async () => {
    const a = await createId("A");
    const b = await createId("B");
    const c = await createId("C");

    expect(valueOf(await reorder([c, a, b])).map((s) => s.slug)).toEqual(["c", "a", "b"]); // spec 007 A7
    for (const ids of [
      [a, b],
      [a, b, b],
      [a, b, c, "tuntematon"],
      [a, b, "tuntematon"],
    ]) {
      expect(await reorder(ids)).toMatchObject({
        error: { code: "FIELD_INVALID", details: { field: "serviceIds" } },
      }); // rajapinta.md
    }
    expect(await slugs()).toEqual(["c", "a", "b"]);
  });
});

describe("DeleteService", () => {
  it("poistaa palvelun ja kuvan, muiden järjestys säilyy", async () => {
    await create("A");
    const id = await createId("B", { image: imageBytes("jpeg") });
    await create("C");

    expect(codeOf(await remove(id))).toBe("OK"); // spec 007 A9

    expect(await slugs()).toEqual(["a", "c"]);
    expect(f.images.names()).toEqual([]);
  });
});

describe("oikeudet ja puuttuva palvelu", () => {
  it("työntekijä ei voi mitään", async () => {
    const id = await createId("A");

    const results = [
      await list(matti),
      await create("B", {}, matti),
      await update(id, "B", {}, matti),
      await reorder([id], matti),
      await remove(id, matti),
    ];
    expect(results.map(codeOf)).toEqual(Array(5).fill("FORBIDDEN")); // spec 007 H1, P2
    expect(await slugs()).toEqual(["a"]);
  });

  it("tuntematon palvelu", async () => {
    expect(codeOf(await update("tuntematon", "A"))).toBe("SERVICE_NOT_FOUND"); // spec 007 H9
    expect(codeOf(await remove("tuntematon"))).toBe("SERVICE_NOT_FOUND");
  });
});

describe("GetServiceBySlug", () => {
  const get = (slug: string, lang: "fi" | "en" = "fi") =>
    new GetServiceBySlug(f.deps).execute({ slug, lang });

  it("palauttaa tekstit kielellä, puuttuvan suomeksi", async () => {
    await create("Lentokenttäkyydit", { title: { fi: "Lentokenttäkyydit", en: "Airport rides" } });

    expect(valueOf(await get("lentokenttakyydit", "en"))).toMatchObject({
      title: { text: "Airport rides", lang: "en" },
      description: { text: "Kuvaus", lang: "fi" },
    }); // spec 007 A2, A3
  });

  it("piilotettua ei löydy", async () => {
    await create("Joulukyydit", { visible: false });

    expect(codeOf(await get("joulukyydit"))).toBe("SERVICE_NOT_FOUND"); // spec 007 H10
    expect(codeOf(await get("ei-ole"))).toBe("SERVICE_NOT_FOUND");
  });
});

describe("SeedServices", () => {
  it("luo kuusi piilotettua palvelua kerran", async () => {
    const seed = () => new SeedServices(f.deps).execute();
    expect(valueOf(await seed())).toEqual({ created: 6 });
    expect(valueOf(await seed())).toEqual({ created: 0 }); // spec 007 A17, O9

    const services = valueOf(await list());
    expect(services.map((s) => s.title.fi)).toEqual([
      "Perus taksipalvelu",
      "Kela-kyydit",
      "Ennakkovaraukset",
      "Pitkät matkat",
      "Yritysasiakkaat",
      "Perhekuljetukset",
    ]);
    expect(services.every((s) => !s.visible)).toBe(true);
    expect(services[1]?.description.fi).toContain("0800 415 700"); // spec 007 O12
    expect(services[1]?.description.fi).toContain("12944");
  });

  it("ei luo mitään, jos yksikin palvelu on", async () => {
    await create("Oma palvelu");

    expect(valueOf(await new SeedServices(f.deps).execute())).toEqual({ created: 0 });
  });
});
