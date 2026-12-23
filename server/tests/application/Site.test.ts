import { beforeEach, describe, expect, it } from "vitest";
import { PublishPost } from "../../src/application/blog/PublishPost.js";
import { CreateService } from "../../src/application/services/CreateService.js";
import { GetPublicSettings } from "../../src/application/site/GetPublicSettings.js";
import { GetFrontPage } from "../../src/application/site/GetFrontPage.js";
import { GetSitemap } from "../../src/application/site/GetSitemap.js";
import type { User } from "../../src/domain/users/User.js";
import { at, ContentFixture, valueOf } from "./fakes/contentFixture.js";

/** Julkisen sivuston koosteet: GetFrontPage, GetSitemap ja GetPublicSettings (speksi 010). */

let f: ContentFixture;
let mikko: User;

beforeEach(async () => {
  f = new ContentFixture("2027-01-04T12:00:00+02:00");
  ({ mikko } = await f.seedStaff());
});

const service = (fi: string, visible: boolean) =>
  new CreateService(f.deps).execute({
    currentUser: f.actor(mikko),
    title: { fi, en: `${fi} EN` },
    description: { fi: "Kuvaus" },
    visible,
  });

describe("GetFrontPage", () => {
  it("kokoaa näkyvät palvelut ja kaluston sivun kielellä", async () => {
    await service("Kela-kyydit", true);
    await service("Joulukyydit", false);
    await f.create(mikko);

    const page = valueOf(await new GetFrontPage(f.deps).execute({ lang: "en" })); // spec 010 A3, A6

    expect(page).toMatchObject({
      announcements: [],
      services: [
        {
          slug: "kela-kyydit",
          title: { text: "Kela-kyydit EN", lang: "en" },
          description: { text: "Kuvaus", lang: "fi" },
        },
      ],
      fleet: [{ name: "Toyota Proace", seats: 8, taxiNumber: "13001" }],
    });
  });
});

describe("GetSitemap", () => {
  it("sisältää näkyvät palvelut ja postaukset kielineen", async () => {
    await service("Kela-kyydit", true);
    await service("Joulukyydit", false);
    await new PublishPost(f.deps).execute({
      currentUser: f.actor(mikko),
      title: "Airport rides",
      content: "Text",
      language: "en",
      showAuthorName: false,
    });

    expect(valueOf(await new GetSitemap(f.deps).execute())).toEqual({
      services: [{ slug: "kela-kyydit", updatedAt: at("12:00") }],
      blogPosts: [{ slug: "airport-rides", language: "en", updatedAt: at("12:00") }],
    });
  });
});

describe("GetPublicSettings", () => {
  it("ei paljasta palvelimen sisäisiä arvoja", async () => {
    const settings = valueOf(await new GetPublicSettings(f.deps).execute());

    expect(settings).toMatchObject({ passwordMinLength: 8, imageMaxBytes: 15_728_640 });
    for (const secret of [
      "loginMaxFailedAttempts",
      "loginLockoutMinutes",
      "accessTokenMinutes",
      "refreshTokenDays",
      "rideOrdersPerIpPerHour",
      "rideOrderRetentionMonths",
    ]) {
      expect(settings).not.toHaveProperty(secret); // asetukset.md, Julkinen-sarake
    }
  });
});
