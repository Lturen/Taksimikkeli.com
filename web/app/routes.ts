import { index, layout, route, type RouteConfig } from "@react-router/dev/routes";

/** Sivut ja osoitteet (ui.md). Julkiset sivut ovat kummallakin kielellä samoja tiedostoja (010 O4). */
const publicPages = (lang: string) => [
  index("routes/public/home.tsx", { id: `${lang}-home` }),
  route("palvelut/:slug", "routes/public/service.tsx", { id: `${lang}-service` }),
  route("blogi", "routes/public/blog.tsx", { id: `${lang}-blog` }),
  route("blogi/:slug", "routes/public/blog-post.tsx", { id: `${lang}-blog-post` }),
  route("tilaa-kyyti", "routes/public/ride-order.tsx", { id: `${lang}-ride-order` }),
  route("tietosuoja", "routes/public/privacy.tsx", { id: `${lang}-privacy` }),
  route("*", "routes/public/not-found.tsx", { id: `${lang}-not-found` }),
];

export default [
  route("sitemap.xml", "routes/public/sitemap.xml.ts"),
  route("robots.txt", "routes/public/robots.txt.ts"),

  route("kirjaudu", "routes/admin/login.tsx"),
  route("hallinta", "routes/admin/layout.tsx", [
    index("routes/admin/calendar.tsx"),
    route("muistiinpanot", "routes/admin/notes.tsx"),
    route("autot", "routes/admin/vehicles.tsx"),
    route("blogi", "routes/admin/blog-admin.tsx"),
    route("kyytitilaukset", "routes/admin/ride-orders.tsx"),
    route("kyytitilaukset/:id", "routes/admin/ride-order.tsx"),
    route("palvelut", "routes/admin/services-admin.tsx"),
    route("ilmoitukset", "routes/admin/announcements-admin.tsx"),
    route("kayttajat", "routes/admin/users.tsx"),
    route("oma-tili", "routes/admin/account.tsx"),
  ]),

  layout("routes/public/layout.tsx", { id: "fi" }, publicPages("fi")),
  route("en", "routes/public/layout.tsx", { id: "en" }, publicPages("en")),
] satisfies RouteConfig;
