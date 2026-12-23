import request from "supertest";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { sha256 } from "../application/fakes/sha256.js";
import { ApiClient, LIISA, MATTI, MIKKO, UNKNOWN_ID, type ImagePart } from "./apiClient.js";
import { brokenJpeg, gif, jpeg, jpegOfSize, MB, phonePortrait, png } from "./images.js";
import { createTestApp, type TestApp } from "./testApp.js";

/**
 * Speksi 006 – Blogi, HTTP:n yli oikeaa testikantaa vasten (A83). Kuvat menevät väliaikaiseen kansioon.
 * Reitit: rajapinta.md, /api/blog-posts, /api/site/blog ja /kuvat.
 * Frontendissä testataan A4:n teksti, A11:n näyttäminen tekstinä ja A23:n canonical.
 */

const NOW = "2027-01-04T12:00:00+02:00";
const TOMORROW = "2027-01-05T12:00:00+02:00";

let t: TestApp;
let api: ApiClient;

const data = (overrides: object = {}) => ({
  title: "Uusi Mersu kalustoon!",
  content: "Eka kappale\n\nToka kappale",
  language: "fi",
  showAuthorName: false,
  ...overrides,
});
const publish = (overrides: object = {}, images: ImagePart[] = [], as: string | null = MATTI) =>
  api.form(as, "post", "/api/blog-posts", data(overrides), images);
const edit = (
  id: string,
  overrides: object = {},
  images: ImagePart[] = [],
  as: string | null = MATTI,
) => api.form(as, "put", `/api/blog-posts/${id}`, data(overrides), images);
const remove = (id: string, as: string | null = MATTI) =>
  api.call(as, "delete", `/api/blog-posts/${id}`);

async function add(overrides: object = {}, images: ImagePart[] = []) {
  return api.okForm(MATTI, "post", "/api/blog-posts", data(overrides), images);
}

const blog = (query = "") => api.ok(null, "get", `/api/site/blog${query}`);
const post = (slug: string) => api.call(null, "get", `/api/site/blog/${slug}`);

function expectRejected(
  res: { status: number; body: { code: string } },
  status: number,
  code: string,
) {
  expect({ status: res.status, code: res.body.code }).toEqual({ status, code });
}

beforeAll(() => {
  t = createTestApp({ now: NOW });
  api = new ApiClient(t);
});

beforeEach(async () => {
  await t.resetDatabase();
  await t.resetUploads();
  t.clock.set(NOW);
  await api.seedStaff();
});

afterAll(async () => {
  await t.close();
});

describe("spec 006 – onnistuneet tilanteet", () => {
  it("A1: postaus ilman kuvaa", async () => {
    const res = await publish(); // spec 006 A1

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      id: expect.any(String),
      slug: "uusi-mersu-kalustoon",
      title: "Uusi Mersu kalustoon!",
      language: "fi",
      showAuthorName: false,
      authorName: "Matti Virtanen",
      byline: "VO-LA Verner Oy",
      publishedAt: NOW,
      canEdit: true,
      canDelete: true,
    });
    expect(res.body.image ?? null).toBeNull();
    expect((await blog()).items[0]).toMatchObject({ byline: "VO-LA Verner Oy", publishedAt: NOW });
  });

  it("A2: postaus 3 MB:n kuvan kanssa", async () => {
    const res = await publish({}, [{ bytes: await jpegOfSize(3 * MB) }]); // spec 006 A2

    expect(res.status).toBe(201);
    const { image } = (await blog()).items[0];
    const file = await request(t.app).get(image.url);
    expect(file.status).toBe(200);
    expect(file.headers["content-type"]).toBe("image/webp");
    expect(file.headers["cache-control"]).toBe("public, max-age=31536000, immutable"); // rajapinta.md
  });

  it("A3: 10 uusinta ensin ja loput 2 seuraavalla sivulla", async () => {
    for (let i = 1; i <= 12; i++) {
      t.clock.set(`2027-01-04T12:${String(i).padStart(2, "0")}:00+02:00`);
      await add({ title: `Postaus ${i}` });
    }

    const [first, second] = [await blog(), await blog("?page=2")]; // spec 006 A3

    expect(first).toMatchObject({ page: 1, pageSize: 10, total: 12 });
    expect(first.items).toHaveLength(10);
    expect(first.items[0].title).toBe("Postaus 12");
    expect(second.items.map((p: { title: string }) => p.title)).toEqual(["Postaus 2", "Postaus 1"]);
  });

  it("A4: tyhjä blogi", async () => {
    expect(await blog()).toEqual({ items: [], page: 1, pageSize: 10, total: 0 }); // spec 006 A4
  });

  it("A5 ja A19: muokkaus muuttaa otsikon ja muokkausajan, ei osoitetta eikä paikkaa", async () => {
    const { id } = await add();
    t.clock.set("2027-01-04T13:00:00+02:00");
    await add({ title: "Uudempi" });
    t.clock.set(TOMORROW);

    const res = await edit(id, { title: "Uusi Mercedes kalustoon" }); // spec 006 A5, A19

    expect(res.status).toBe(200);
    expect((await blog()).items).toMatchObject([
      { title: "Uudempi" },
      {
        title: "Uusi Mercedes kalustoon",
        slug: "uusi-mersu-kalustoon",
        publishedAt: NOW,
        editedAt: TOMORROW,
      },
    ]);
  });

  it("A6 ja A22: vaihdettu kuva saa uuden nimen, ja vanha poistuu levyltä", async () => {
    const { id } = await add({}, [{ bytes: await jpeg() }]);

    const res = await edit(id, {}, [{ bytes: await png() }]); // spec 006 A6, A22

    expect(res.body.image.url).toBe("/kuvat/blogi/uusi-mersu-kalustoon-2.webp");
    expect(await t.uploadedFiles()).toEqual(["blogi/uusi-mersu-kalustoon-2.webp"]);
  });

  it("A112: vanhaa kuvan nimeä ei käytetä uudelleen, koska selain säilyttää sen välimuistissa", async () => {
    const { id } = await add({}, [{ bytes: await jpeg() }]);
    await edit(id, {}, [{ bytes: await jpeg() }]);
    await edit(id, { removeImage: true });

    const res = await edit(id, {}, [{ bytes: await jpeg() }]);

    expect(res.body.image.url).toBe("/kuvat/blogi/uusi-mersu-kalustoon-3.webp");
  });

  it("A7: kuvan poisto säilyttää postauksen", async () => {
    const { id } = await add({}, [{ bytes: await jpeg() }]);

    const res = await edit(id, { removeImage: true }); // spec 006 A7

    expect(res.status).toBe(200);
    expect(res.body.image ?? null).toBeNull();
    expect(await t.uploadedFiles()).toEqual([]);
  });

  it("A8: oman postauksen poisto", async () => {
    const { id } = await add({}, [{ bytes: await jpeg() }]);

    expect((await remove(id)).status).toBe(204); // spec 006 A8
    expect((await blog()).items).toEqual([]);
    expect(await t.uploadedFiles()).toEqual([]);
  });

  it("A9: SuperAdmin poistaa toisen postauksen", async () => {
    const { id } = await add();

    expect((await remove(id, MIKKO)).status).toBe(204); // spec 006 A9
    expect((await blog()).items).toEqual([]);
  });

  it("A10: poistetun työntekijän postaus näkyy nimellä, ja SuperAdmin voi poistaa sen", async () => {
    const { id, slug } = await add({ showAuthorName: true });
    await api.ok(MIKKO, "delete", `/api/users/${await api.idOf(MATTI)}`);

    expect((await post(slug)).body.byline).toBe("Matti Virtanen"); // spec 006 A10
    expect((await remove(id, MIKKO)).status).toBe(204);
  });

  it("A11 ja A12: HTML ja kappaleet palautetaan sellaisenaan", async () => {
    const content = "<script>alert(1)</script>\n\nToka";
    const { slug } = await add({ content: `\n${content}  \n` }); // spec 006 A11, A12

    expect((await post(slug)).body.content).toBe(content);
  });

  it("A13: raja-arvot", async () => {
    for (const overrides of [
      { title: "a" },
      { title: "a".repeat(150) },
      { content: "b" },
      { content: "b".repeat(10_000) },
    ]) {
      expect((await publish(overrides)).status).toBe(201); // spec 006 A13
    }
    expect((await publish({}, [{ bytes: await jpegOfSize(15 * MB) }])).status).toBe(201);
  });

  it("A14: oma nimi näkyviin ja piiloon", async () => {
    const { id, slug } = await add();

    await edit(id, { showAuthorName: true }); // spec 006 A14
    expect((await post(slug)).body.byline).toBe("Matti Virtanen");
    await edit(id, { showAuthorName: false });
    expect((await post(slug)).body.byline).toBe("VO-LA Verner Oy");
  });

  it("A15: hallintalistalla näkyy kirjoittaja", async () => {
    await add();

    const list = await api.ok(MIKKO, "get", "/api/blog-posts"); // spec 006 A15

    expect(list).toMatchObject({
      total: 1,
      items: [{ authorName: "Matti Virtanen", canEdit: false, canDelete: true }],
    });
  });

  it("A16: piilotiedot poistetaan, ja pystykuva on oikein päin", async () => {
    await add({}, [{ bytes: await phonePortrait() }]); // spec 006 A16

    const image = sharp(await t.readUpload("blogi/uusi-mersu-kalustoon.webp"));
    const meta = await image.metadata();
    expect([meta.width, meta.height]).toEqual([20, 40]);
    expect(meta.exif).toBeUndefined();
    expect(meta.orientation ?? 1).toBe(1);
    // Vasen puoli (punainen) on 90° myötäpäivään käännettynä ylhäällä.
    const { data: pixels, info } = await image.raw().toBuffer({ resolveWithObject: true });
    const redAt = (y: number) => pixels[(y * info.width + 10) * info.channels] ?? 0;
    expect(redAt(5)).toBeGreaterThan(200);
    expect(redAt(35)).toBeLessThan(50);
  });

  it("A17: kuvausteksti on vapaaehtoinen", async () => {
    const image = { bytes: await jpeg() };

    const long = await publish({ imageAlt: "a".repeat(150) }, [image]); // spec 006 A17
    const none = await publish({}, [image]);

    expect(long.body.image.alt).toHaveLength(150);
    expect(none.status).toBe(201);
    expect(none.body.image.alt ?? null).toBeNull();
  });

  it("A18: postaus löytyy osoitteestaan", async () => {
    await add();

    const res = await post("uusi-mersu-kalustoon"); // spec 006 A18

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Uusi Mersu kalustoon!");
  });

  it("A20: sama otsikko saa numeron", async () => {
    await add({ title: "Talvirenkaat vaihdettu" });

    const res = await publish({ title: "Talvirenkaat vaihdettu" }, [], LIISA); // spec 006 A20

    expect(res.body.slug).toBe("talvirenkaat-vaihdettu-2");
  });

  it("A20: sama otsikko kahdessa samanaikaisessa julkaisussa, molemmat onnistuvat", async () => {
    const responses = await Promise.all([publish(), publish({}, [], LIISA)]); // B12

    expect(responses.map((r) => r.status)).toEqual([201, 201]);
    expect(responses.map((r) => r.body.slug).sort()).toEqual([
      "uusi-mersu-kalustoon",
      "uusi-mersu-kalustoon-2",
    ]);
  });

  it("A21: kuva nimetään postauksen mukaan ja pienennetään", async () => {
    const res = await publish({}, [{ bytes: await jpeg(4000, 3000), fileName: "IMG_2041.jpg" }]); // spec 006 A21

    expect(res.body.image).toMatchObject({
      url: "/kuvat/blogi/uusi-mersu-kalustoon.webp",
      width: 1600,
      height: 1200,
    });
    expect(JSON.stringify(res.body)).not.toContain("IMG_2041");
    const meta = await sharp(await t.readUpload("blogi/uusi-mersu-kalustoon.webp")).metadata();
    expect(meta).toMatchObject({ format: "webp", width: 1600, height: 1200 });
  });

  it("A21: pientä kuvaa ei suurenneta (B8)", async () => {
    const res = await publish({}, [{ bytes: await png(40, 20) }]);

    expect(res.body.image).toMatchObject({ width: 40, height: 20 });
  });

  it("A23: englanninkielinen postaus", async () => {
    await publish({ title: "Airport rides in winter", language: "en" }, [], LIISA); // spec 006 A23

    expect((await post("airport-rides-in-winter")).body.language).toBe("en");
  });

  it("kieli on oletuksena suomi (B13)", async () => {
    expect((await publish({ language: undefined })).body.language).toBe("fi");
  });
});

describe("spec 006 – hylkäykset", () => {
  it("H1: kirjautumaton ei julkaise, muokkaa eikä poista", async () => {
    const { id } = await add();

    for (const res of [
      await publish({}, [], null),
      await edit(id, {}, [], null),
      await remove(id, null),
      await api.call(null, "get", "/api/blog-posts"),
    ]) {
      expectRejected(res, 401, "AUTH_REQUIRED"); // spec 006 H1
    }
  });

  it("H2 ja H3: toisen postausta ei muokata, SuperAdmin voi vain poistaa", async () => {
    const { id } = await add();

    expectRejected(await edit(id, { title: "x" }, [], LIISA), 403, "FORBIDDEN"); // spec 006 H2
    expectRejected(await remove(id, LIISA), 403, "FORBIDDEN");
    expectRejected(await edit(id, { title: "x" }, [], MIKKO), 403, "FORBIDDEN"); // spec 006 H3
    expect((await blog()).items).toMatchObject([{ title: "Uusi Mersu kalustoon!" }]);
  });

  it.each([
    [{ title: "  " }, "title", "required"], // spec 006 H4
    [{ title: "a".repeat(151) }, "title", "tooLong"],
    [{ content: "\n " }, "content", "required"], // spec 006 H5
    [{ content: "a".repeat(10_001) }, "content", "tooLong"],
    [{ imageAlt: "a".repeat(151) }, "imageAlt", "tooLong"], // spec 006 H14
  ])("H4, H5 ja H14: virheellinen teksti (tapaus %#)", async (overrides, field, reason) => {
    const res = await publish(overrides, [{ bytes: await jpeg() }]);

    expectRejected(res, 422, "FIELD_INVALID");
    expect(res.body.details).toMatchObject({ field, reason });
    expect((await blog()).total).toBe(0);
    expect(await t.uploadedFiles()).toEqual([]);
  });

  it.each(["title", "content"])("H4 ja H5: %s puuttuu → 400 INVALID_REQUEST", async (field) => {
    expectRejected(await publish({ [field]: undefined }), 400, "INVALID_REQUEST");
  });

  it("H14: kuvausteksti ilman kuvaa", async () => {
    const res = await publish({ imageAlt: "Auto" }); // spec 006 H14

    expectRejected(res, 422, "FIELD_INVALID");
    expect(res.body.details.field).toBe("imageAlt");
  });

  it("H6: tavu yli 15 MB → 422 IMAGE_TOO_LARGE", async () => {
    expectRejected(
      await publish({}, [{ bytes: await jpegOfSize(15 * MB + 1) }]),
      422,
      "IMAGE_TOO_LARGE",
    ); // spec 006 H6
    expect(await t.uploadedFiles()).toEqual([]);
  });

  it("H7 ja H8: väärä tyyppi sisällön mukaan → 422 IMAGE_TYPE_NOT_ALLOWED", async () => {
    const files = {
      gif: await gif(), // spec 006 H7
      svg: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>'),
      pdf: Buffer.from("%PDF-1.7\n"),
      text: Buffer.from("tämä on tekstiä"), // spec 006 H8
    };
    for (const bytes of Object.values(files)) {
      expectRejected(
        await publish({}, [{ bytes, fileName: "kuva.jpg" }]),
        422,
        "IMAGE_TYPE_NOT_ALLOWED",
      );
    }
  });

  it("H9: kaksi kuvaa → 422 TOO_MANY_IMAGES", async () => {
    const image = { bytes: await jpeg() };

    expectRejected(await publish({}, [image, image]), 422, "TOO_MANY_IMAGES"); // spec 006 H9
  });

  it("H10: pyynnön kirjoittaja ja julkaisuaika ohitetaan", async () => {
    const res = await publish({
      authorId: await api.idOf(LIISA),
      publishedAt: "2020-01-01T00:00:00+02:00",
      slug: "oma-osoite",
    }); // spec 006 H10

    expect(res.body).toMatchObject({
      authorName: "Matti Virtanen",
      publishedAt: NOW,
      slug: "uusi-mersu-kalustoon",
    });
  });

  it.each([UNKNOWN_ID, "abc"])("H11: postausta %s ei ole", async (id) => {
    expectRejected(await edit(id), 404, "BLOG_POST_NOT_FOUND"); // spec 006 H11
    expectRejected(await remove(id), 404, "BLOG_POST_NOT_FOUND");
  });

  it("H11: poistettu postaus ei löydy osoitteestaan", async () => {
    const { id, slug } = await add();
    await remove(id);

    expectRejected(await post(slug), 404, "BLOG_POST_NOT_FOUND"); // spec 006 H11, 010 H3
  });

  it("H12: tallennus levylle epäonnistuu → 500 IMAGE_SAVE_FAILED", async () => {
    await t.breakUploads();

    const res = await publish({}, [{ bytes: await jpeg() }]); // spec 006 H12

    expectRejected(res, 500, "IMAGE_SAVE_FAILED");
    expect(JSON.stringify(res.body)).not.toMatch(/ENOTDIR|\/tmp/);
    expect((await blog()).total).toBe(0);
  });

  it("H13: piilotettu nimi ja kirjoittajan tunniste eivät näy julkisesti", async () => {
    const { slug } = await add();
    const author = await api.idOf(MATTI);

    const list = await blog();
    const single = (await post(slug)).body; // spec 006 H13, B10

    for (const body of [list, single]) {
      expect(JSON.stringify(body)).not.toMatch(new RegExp(`Matti|${author}|showAuthorName`));
    }
  });

  it("H15: rikkinäinen kuva → 422 IMAGE_UNREADABLE", async () => {
    expectRejected(await publish({}, [{ bytes: await brokenJpeg() }]), 422, "IMAGE_UNREADABLE"); // spec 006 H15
    expect((await blog()).total).toBe(0);
    expect(await t.uploadedFiles()).toEqual([]);
  });

  it("H16: tuntematon kieli → 400 INVALID_REQUEST", async () => {
    expectRejected(await publish({ language: "de" }), 400, "INVALID_REQUEST"); // spec 006 H16
  });

  it("H17: tuntematon osoite → 404", async () => {
    expectRejected(await post("ei-ole-olemassa"), 404, "BLOG_POST_NOT_FOUND"); // spec 006 H17
  });

  it("data ei ole JSON:ia tai puuttuu → 400 INVALID_REQUEST", async () => {
    const { accessToken } = (
      await request(t.app)
        .post("/api/auth/login")
        .send({ email: MATTI, password: sha256("Taksi-2026") })
    ).body;
    const send = () =>
      request(t.app).post("/api/blog-posts").set("Authorization", `Bearer ${accessToken}`);

    expectRejected(await send().field("data", "{rikki"), 400, "INVALID_REQUEST");
    expectRejected(await send().field("muu", "x"), 400, "INVALID_REQUEST");
  });

  it.each(["/kuvat/blogi/ei-ole.webp", "/kuvat/..%2F.env", "/kuvat/blogi/..%2F..%2Fpackage.json"])(
    "kuvaa %s ei ole → 404",
    async (path) => {
      expect((await request(t.app).get(path)).status).toBe(404);
    },
  );
});
