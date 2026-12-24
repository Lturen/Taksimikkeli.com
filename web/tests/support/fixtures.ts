import { apiError, type FakeApi } from "./fakeApi";

/** Testidata rajapinta.md:n muodossa. Nykyhetki on ma 4.1.2027 klo 12. */

const text = (fi: string, en: string | null, lang: string | null) =>
  lang === "en" && en !== null ? { text: en, lang: "en" } : { text: fi, lang: "fi" };

export const SETTINGS = {
  passwordMinLength: 8,
  passwordMaxLength: 128,
  userNameMaxLength: 100,
  emailMaxLength: 100,
  vehicleNameMaxLength: 100,
  registrationNumberMaxLength: 10,
  taxiNumberMaxLength: 10,
  maxSeats: 8,
  shiftMaxHours: 24,
  shiftInfoMaxLength: 500,
  calendarMaxRangeDays: 62,
  noteMaxLength: 2500,
  blogTitleMaxLength: 150,
  blogContentMaxLength: 10000,
  imageMaxBytes: 15728640,
  imageAltMaxLength: 150,
  serviceTitleMaxLength: 100,
  serviceDescriptionMaxLength: 2000,
  announcementTitleMaxLength: 100,
  announcementContentMaxLength: 2000,
  rideOrderNameMaxLength: 100,
  rideOrderPhoneMinLength: 5,
  rideOrderPhoneMaxLength: 20,
  rideOrderAddressMaxLength: 200,
  rideOrderDetailsMaxLength: 1000,
  rideOrderMessageMaxLength: 1000,
  pickupMinHoursAhead: 2,
  pickupMaxMonthsAhead: 3,
};

export const publicServices = (lang: string | null) => [
  {
    slug: "perus-taksipalvelu",
    title: text("Perus taksipalvelu", null, lang),
    description: text("Kyyti minne vain Mikkelissä <b>heti</b>", null, lang),
    updatedAt: "2027-01-02T12:00:00+02:00",
  },
  {
    slug: "kela-kyydit",
    title: text("Kela-kyydit", "Kela rides", lang),
    description: text("Kyydit Kelan korvaamana", "Rides reimbursed by Kela", lang),
    image: {
      url: "/kuvat/palvelut/kela-kyydit.webp",
      width: 1600,
      height: 1200,
      alt: text("Taksi sairaalan edessä", "Taxi at the hospital", lang),
    },
    updatedAt: "2027-01-03T12:00:00+02:00",
  },
];

export const ANNOUNCEMENT = {
  title: { text: "Ajamme joulunakin", lang: "fi" },
  content: { text: "Tilaa kyyti ajoissa <i>jouluksi</i>", lang: "fi" },
};

export const FLEET = [
  {
    name: "Mercedes-Benz E",
    seats: 4,
    taxiNumber: "12944",
    image: { url: "/kuvat/autot/mercedes-benz-e.webp", width: 1600, height: 1200, alt: null },
  },
  { name: "VW Caddy Maxi", seats: 7, taxiNumber: "13001" },
];

export const FINNISH_POST = {
  slug: "uusi-mersu-kalustoon",
  title: "Uusi Mersu kalustoon!",
  content: "<script>alert(1)</script>\n\nToinen kappale",
  language: "fi",
  byline: "VO-LA Verner Oy",
  publishedAt: "2027-01-04T12:00:00+02:00",
  image: {
    url: "/kuvat/blogi/uusi-mersu-kalustoon.webp",
    width: 1600,
    height: 1200,
    alt: "Uusi musta Mercedes",
  },
};

export const ENGLISH_POST = {
  slug: "airport-rides-in-winter",
  title: "Airport rides in winter",
  content: "Book early.",
  language: "en",
  byline: "Liisa Laine",
  publishedAt: "2027-01-03T12:00:00+02:00",
  editedAt: "2027-01-04T09:00:00+02:00",
};

export const OPTIONS = {
  canOrder: true,
  maxPassengers: 7,
  vehicles: [
    { id: "auto-mercedes", ...FLEET[0] },
    { id: "auto-caddy", ...FLEET[1] },
  ],
};

export const page = <T>(items: T[], total = items.length, number = 1, pageSize = 10) => ({
  items,
  page: number,
  pageSize,
  total,
});

/** Julkisen sivuston tavallinen tilanne: kaksi palvelua, ilmoitus, kaksi autoa ja kaksi postausta. */
export function publicSite(api: FakeApi): FakeApi {
  const lang = (query: URLSearchParams) => query.get("lang");
  api
    .on("GET /api/settings", { body: SETTINGS })
    .on("GET /api/site/home", ({ query }) => ({
      body: {
        announcements: [ANNOUNCEMENT],
        services: publicServices(lang(query)),
        fleet: FLEET,
      },
    }))
    .on("GET /api/site/services", ({ query }) => ({ body: publicServices(lang(query)) }))
    .on("GET /api/site/blog", { body: page([FINNISH_POST, ENGLISH_POST]) })
    .on("GET /api/site/sitemap", {
      body: {
        services: publicServices("fi").map(({ slug, updatedAt }) => ({ slug, updatedAt })),
        blogPosts: [FINNISH_POST, ENGLISH_POST].map((p) => ({
          slug: p.slug,
          language: p.language,
          updatedAt: p.publishedAt,
        })),
      },
    })
    .on("GET /api/ride-orders/options", { body: OPTIONS });
  for (const service of publicServices("fi")) {
    api.on(`GET /api/site/services/${service.slug}`, ({ query }) => ({
      body: publicServices(lang(query)).find((s) => s.slug === service.slug),
    }));
  }
  for (const post of [FINNISH_POST, ENGLISH_POST]) {
    api.on(`GET /api/site/blog/${post.slug}`, { body: post });
  }
  api.on("GET /api/site/services/piilotettu", apiError(404, "SERVICE_NOT_FOUND"));
  api.on("GET /api/site/blog/poistettu", apiError(404, "BLOG_POST_NOT_FOUND"));
  return signedOut(api);
}

export const MIKKO = {
  id: "mikko",
  name: "Mikko Muttilainen",
  email: "mikko@taksimikkeli.com",
  role: "SuperAdmin",
};
export const MATTI = {
  id: "matti",
  name: "Matti Virtanen",
  email: "matti@taksimikkeli.com",
  role: "Admin",
};
export type FakeUser = typeof MIKKO;

export const authResult = (user: FakeUser, accessToken = "token-1") => ({
  accessToken,
  accessTokenExpiresAt: "2027-01-04T12:15:00+02:00",
  user,
});

export function signedOut(api: FakeApi): FakeApi {
  return api
    .on("POST /api/auth/refresh", apiError(401, "AUTH_REQUIRED"))
    .on("GET /api/me", apiError(401, "AUTH_REQUIRED"));
}

export function signedIn(api: FakeApi, user: FakeUser): FakeApi {
  return api
    .on("GET /api/settings", { body: SETTINGS })
    .on("POST /api/auth/refresh", { body: authResult(user) })
    .on("POST /api/auth/logout", { status: 204 })
    .on("GET /api/me", { body: user });
}

export const VEHICLE = {
  id: "auto-mercedes",
  name: "Mercedes-Benz E",
  registrationNumber: "ABC-123",
  taxiNumber: "12944",
  seats: 4,
  status: "InService",
  notes: [],
};

export const SHIFT = {
  id: "vuoro-1",
  driver: { id: "matti", name: "Matti Virtanen" },
  vehicle: {
    id: "auto-mercedes",
    name: "Mercedes-Benz E",
    taxiNumber: "12944",
    status: "InService",
    isDeleted: false,
  },
  startsAt: "2027-01-05T08:00:00+02:00",
  endsAt: "2027-01-05T16:00:00+02:00",
  info: "Kela-ajo",
  createdByName: "Mikko Muttilainen",
  notes: [],
  vehicleInService: true,
  canEdit: true,
  canEditEndOnly: false,
  canDelete: true,
};

export const NOTE = {
  id: "note-1",
  content: "Vasen takarengas pehmeä",
  authorName: "Matti Virtanen",
  createdAt: "2027-01-04T10:00:00+02:00",
  canEdit: true,
  canDelete: true,
};

export const ADMIN_POST = {
  ...FINNISH_POST,
  id: "post-1",
  showAuthorName: false,
  authorName: "Matti Virtanen",
  canEdit: true,
  canDelete: true,
};

export const ADMIN_SERVICE = {
  id: "service-1",
  slug: "kela-kyydit",
  title: { fi: "Kela-kyydit", en: "Kela rides" },
  description: { fi: "Kyydit Kelan korvaamana" },
  visible: false,
  position: 1,
  createdAt: "2027-01-04T10:00:00+02:00",
};

export const ADMIN_ANNOUNCEMENT = {
  id: "ann-1",
  title: { fi: "Ajamme joulunakin" },
  content: { fi: "Tilaa ajoissa" },
  visibleFrom: "2027-01-04T10:00:00+02:00",
  status: "Active",
  authorName: "Mikko Muttilainen",
  createdAt: "2027-01-04T10:00:00+02:00",
};

export const RIDE_ORDER = {
  id: "order-1",
  status: "New",
  name: "Anna Asiakas",
  phone: "0401234567",
  email: "anna@example.com",
  pickupAddress: "Hallituskatu 1",
  destination: "Lentokenttä",
  pickupTime: "2027-01-05T14:30:00+02:00",
  passengers: 2,
  details: "<b>Kiire</b>",
  language: "fi",
  ipAddress: "203.0.113.7",
  device: "Mozilla/5.0",
  consentAt: "2027-01-04T10:00:00+02:00",
  createdAt: "2027-01-04T10:00:00+02:00",
  pickupTimePassed: false,
  canAccept: true,
  canReject: true,
};
