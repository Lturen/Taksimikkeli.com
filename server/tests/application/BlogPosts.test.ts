import { beforeEach, describe, expect, it } from "vitest";
import { DeletePost } from "../../src/application/blog/DeletePost.js";
import { EditPost } from "../../src/application/blog/EditPost.js";
import { GetPost } from "../../src/application/blog/GetPost.js";
import { ListPosts } from "../../src/application/blog/ListPosts.js";
import { ListPublicPosts } from "../../src/application/blog/ListPublicPosts.js";
import { PublishPost } from "../../src/application/blog/PublishPost.js";
import type { User } from "../../src/domain/users/User.js";
import { codeOf, ContentFixture, valueOf } from "./fakes/contentFixture.js";
import { imageBytes } from "./fakes/FakeImageStore.js";
import { testSettings } from "./fakes/testSettings.js";

/** Blogin use caset: oikeudet (B3, B4), osoitteet (B12), kuvat (B7, B11) ja julkinen nimi (B10). */

let f: ContentFixture;
let mikko: User;
let matti: User;
let liisa: User;

async function start(settings = testSettings()) {
  f = new ContentFixture("2027-01-04T12:00:00+02:00", settings);
  ({ mikko, matti } = await f.seedStaff());
  liisa = await f.seedLiisa();
}

beforeEach(() => start());

const CONTENT = {
  title: "Uusi Mersu",
  content: "Teksti",
  language: "fi" as const,
  showAuthorName: false,
};
const publish = (overrides: object = {}, actor = matti) =>
  new PublishPost(f.deps).execute({ currentUser: f.actor(actor), ...CONTENT, ...overrides });
const publishId = async (overrides: object = {}) => valueOf(await publish(overrides)).id;
const edit = (postId: string, overrides: object = {}, actor = matti) =>
  new EditPost(f.deps).execute({ currentUser: f.actor(actor), postId, ...CONTENT, ...overrides });
const remove = (postId: string, actor = matti) =>
  new DeletePost(f.deps).execute({ currentUser: f.actor(actor), postId });
const publicPage = async (page = 1) => valueOf(await new ListPublicPosts(f.deps).execute({ page }));

describe("PublishPost", () => {
  it("tallentaa kirjoittajan, ajan ja kuvan osoitetunnuksen nimellä", async () => {
    const post = valueOf(await publish({ image: imageBytes("png"), imageAlt: "Auto" })); // spec 006 A2, A21

    expect(post).toMatchObject({
      slug: "uusi-mersu",
      authorName: "Matti Virtanen",
      byline: "VO-LA Verner Oy",
      publishedAt: f.clock.now(),
      image: { url: "/kuvat/blogi/uusi-mersu.webp", width: 1600, height: 1200, alt: "Auto" },
      canEdit: true,
      canDelete: true,
    });
    expect(f.images.names()).toEqual(["blogi/uusi-mersu.webp"]);
  });

  it("antaa samalle otsikolle numeron", async () => {
    await publish();

    expect(valueOf(await publish({}, liisa)).slug).toBe("uusi-mersu-2"); // spec 006 A20, B12
  });

  it.each([
    [{ image: imageBytes("gif") }, "IMAGE_TYPE_NOT_ALLOWED"], // spec 006 H7
    [{ image: imageBytes("jpeg", 1001) }, "IMAGE_TOO_LARGE"], // spec 006 H6
    [{ image: imageBytes("jpeg"), title: " " }, "FIELD_INVALID"], // spec 006 H4
    [{ image: imageBytes("jpeg"), imageAlt: "a".repeat(151) }, "FIELD_INVALID"], // spec 006 H14
  ])("hylkäys ei jätä postausta eikä kuvaa (tapaus %#)", async (overrides, code) => {
    await start(testSettings({ imageMaxBytes: 1000 }));

    expect(codeOf(await publish(overrides))).toBe(code);
    expect(f.uow.blogPosts.all()).toEqual([]);
    expect(f.images.names()).toEqual([]);
  });

  it.each(["IMAGE_SAVE_FAILED", "IMAGE_UNREADABLE"] as const)(
    "%s: postausta ei luoda ilman kuvaa",
    async (code) => {
      f.images.storeError = code;

      expect(codeOf(await publish({ image: imageBytes("jpeg") }))).toBe(code); // spec 006 H12, H15
      expect(f.uow.blogPosts.all()).toEqual([]);
    },
  );
});

describe("EditPost", () => {
  it("vaihdettu kuva saa aina uuden nimen, ja vanha poistuu", async () => {
    const image = imageBytes("jpeg");
    const id = await publishId({ image });

    await edit(id, { image, title: "Uusi Mercedes" });
    expect(f.images.names()).toEqual(["blogi/uusi-mersu-2.webp"]); // spec 006 A19, A22, B7

    await edit(id, { removeImage: true });
    expect(f.images.names()).toEqual([]); // spec 006 A7

    await edit(id, { image });
    expect(f.images.names()).toEqual(["blogi/uusi-mersu-3.webp"]); // A112
  });

  it("numero ohittaa toisen postauksen kuvan nimen", async () => {
    const image = imageBytes("jpeg");
    const id = await publishId({ image });
    await publish({ image }); // osoitetunnus ja kuva uusi-mersu-2

    await edit(id, { image });

    expect(f.images.names()).toEqual(["blogi/uusi-mersu-2.webp", "blogi/uusi-mersu-3.webp"]); // B11
  });

  it("ilman kuvamuutosta kuva säilyy", async () => {
    const id = await publishId({ image: imageBytes("jpeg") });

    const post = valueOf(await edit(id, { title: "Toinen" })); // spec 006 A5

    expect(post.image?.url).toBe("/kuvat/blogi/uusi-mersu.webp");
  });

  it("epäonnistunut uusi kuva säilyttää vanhan", async () => {
    const id = await publishId({ image: imageBytes("jpeg") });
    f.images.storeError = "IMAGE_SAVE_FAILED";

    expect(codeOf(await edit(id, { image: imageBytes("png") }))).toBe("IMAGE_SAVE_FAILED");
    expect(f.images.names()).toEqual(["blogi/uusi-mersu.webp"]);
    expect(f.uow.blogPosts.all()[0]?.image?.fileName).toBe("blogi/uusi-mersu.webp");
  });

  it("onnistuu, vaikka vanhan tiedoston poisto epäonnistuu, ja virhe kirjataan lokiin", async () => {
    const id = await publishId({ image: imageBytes("jpeg") });
    f.images.deleteFails = true;

    expect(codeOf(await edit(id, { removeImage: true }))).toBe("OK"); // spec 006 O8
    expect(f.logger.text()).toContain("blogi/uusi-mersu.webp");
  });

  it("vain kirjoittaja muokkaa", async () => {
    const id = await publishId();

    expect(codeOf(await edit(id, {}, liisa))).toBe("FORBIDDEN"); // spec 006 H2
    expect(codeOf(await edit(id, {}, mikko))).toBe("FORBIDDEN"); // spec 006 H3
    expect(codeOf(await edit("tuntematon"))).toBe("BLOG_POST_NOT_FOUND"); // spec 006 H11
  });
});

describe("DeletePost", () => {
  it("kirjoittaja ja SuperAdmin poistavat, kuva poistuu levyltä", async () => {
    const first = await publishId({ image: imageBytes("jpeg") });
    const second = await publishId();

    expect(codeOf(await remove(first, liisa))).toBe("FORBIDDEN"); // spec 006 H2
    expect(codeOf(await remove(first))).toBe("OK"); // spec 006 A8
    expect(codeOf(await remove(second, mikko))).toBe("OK"); // spec 006 A9
    expect(codeOf(await remove(second))).toBe("BLOG_POST_NOT_FOUND"); // spec 006 H11
    expect(f.images.names()).toEqual([]);
  });

  it("onnistuu, vaikka tiedoston poisto epäonnistuu", async () => {
    const id = await publishId({ image: imageBytes("jpeg") });
    f.images.deleteFails = true;

    expect(codeOf(await remove(id))).toBe("OK"); // spec 006 O8
    expect(f.uow.blogPosts.all()).toEqual([]);
  });
});

describe("julkinen blogi ja hallintalista", () => {
  it("piilotettu nimi ei näy julkisesti, mutta näkyy kirjautuneille", async () => {
    await publish();

    const [post] = (await publicPage()).items;
    expect(post?.byline).toBe("VO-LA Verner Oy");
    expect(JSON.stringify(post)).not.toMatch(new RegExp(`Matti|${matti.id}`)); // spec 006 H13, B10

    const admin = valueOf(
      await new ListPosts(f.deps).execute({ currentUser: f.actor(mikko), page: 1 }),
    );
    expect(admin.items).toMatchObject([
      { authorName: "Matti Virtanen", canEdit: false, canDelete: true },
    ]); // spec 006 A15
  });

  it("poistetun kirjoittajan nimi säilyy", async () => {
    await publish({ showAuthorName: true });
    await f.deleteUser(matti);

    expect((await publicPage()).items).toMatchObject([{ byline: "Matti Virtanen" }]); // spec 006 A10, B6
  });

  it("sivuttaa uusin ensin", async () => {
    await start(testSettings({ blogPageSize: 2 }));
    for (const title of ["A", "B", "C"]) {
      f.clock.advanceMinutes(1);
      await publish({ title });
    }

    expect(await publicPage()).toMatchObject({
      items: [{ title: "C" }, { title: "B" }],
      page: 1,
      pageSize: 2,
      total: 3,
    }); // spec 006 A3
    expect((await publicPage(2)).items).toMatchObject([{ title: "A" }]);
  });

  it("GetPost löytää osoitteella ja hylkää tuntemattoman", async () => {
    await publish();
    const get = (slug: string) => new GetPost(f.deps).execute({ slug });

    expect(valueOf(await get("uusi-mersu")).title).toBe("Uusi Mersu"); // spec 006 A18
    expect(codeOf(await get("ei-ole"))).toBe("BLOG_POST_NOT_FOUND"); // spec 006 H17
  });
});
