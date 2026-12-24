import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, NavLink, Outlet, useLoaderData, type MetaFunction } from "react-router";
import { getSettings, logout } from "../../api/auth";
import { RequireLogin } from "../../auth/RequireLogin";
import { signOut } from "../../auth/session";
import { useIsSuperAdmin } from "../../auth/SessionContext";
import { Loading } from "../../components/DataView";
import { LanguageButton } from "../../components/LanguageButton";
import { ErrorMessage } from "../../components/Message";
import { SettingsContext } from "../../components/SettingsContext";
import { translator } from "../../i18n";
import styles from "./admin.module.css";

export { AdminError as ErrorBoundary } from "../../components/DataView";

export const meta: MetaFunction = () => {
  const t = translator("fi");
  return [
    { title: `${t("nav.admin")} – ${t("site.name")}` },
    { name: "robots", content: "noindex" },
  ];
};

/** Lomakkeiden rajat kaikille hallintasivuille (kielto 8). */
export const clientLoader = () => getSettings();

export const HydrateFallback = Loading;

const PAGES = [
  { path: "/hallinta", key: "calendar", superAdminOnly: false },
  { path: "/hallinta/muistiinpanot", key: "notes", superAdminOnly: false },
  { path: "/hallinta/autot", key: "vehicles", superAdminOnly: false },
  { path: "/hallinta/blogi", key: "blog", superAdminOnly: false },
  { path: "/hallinta/kyytitilaukset", key: "rideOrders", superAdminOnly: true },
  { path: "/hallinta/palvelut", key: "services", superAdminOnly: true },
  { path: "/hallinta/ilmoitukset", key: "announcements", superAdminOnly: true },
  { path: "/hallinta/kayttajat", key: "users", superAdminOnly: true },
  { path: "/hallinta/oma-tili", key: "account", superAdminOnly: false },
] as const;

export default function AdminLayout() {
  const settings = useLoaderData<typeof clientLoader>();
  return (
    <RequireLogin>
      <SettingsContext value={settings}>
        <AdminHeader />
        <main className="container">
          <Outlet />
        </main>
      </SettingsContext>
    </RequireLogin>
  );
}

/** Valikko näyttää vain omat sivut. Se on mukavuutta, ei suojaus (kielto 10). */
function AdminHeader() {
  const { t } = useTranslation();
  const isSuperAdmin = useIsSuperAdmin();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function leave() {
    try {
      await logout();
    } catch (failure) {
      setError(failure); // Istunto on yhä voimassa, joten käyttäjälle ei näytetä uloskirjautumista.
      return;
    }
    signOut(true);
  }

  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label={t("admin.menuLabel")}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls="hallinnan-valikko"
          onClick={() => setOpen(!open)}
        >
          {t("nav.menu")}
        </button>
        <ul id="hallinnan-valikko" className={open ? styles.open : undefined}>
          {PAGES.filter((page) => isSuperAdmin || !page.superAdminOnly).map((page) => (
            <li key={page.path}>
              <NavLink to={page.path} end={page.key === "calendar"} onClick={() => setOpen(false)}>
                {t(`admin.pages.${page.key}`)}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className={styles.tools}>
          <Link to="/">{t("admin.toSite")}</Link>
          <LanguageButton />
          <button type="button" onClick={() => void leave()}>
            {t("admin.logout")}
          </button>
        </div>
      </nav>
      <ErrorMessage error={error} />
    </header>
  );
}
