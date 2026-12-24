import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Link,
  Outlet,
  useLoaderData,
  useLocation,
  useNavigation,
  useRouteLoaderData,
  type LoaderFunctionArgs,
} from "react-router";
import { fetchServices } from "../../api/site";
import type { PublicService } from "../../api/types";
import { useSession } from "../../auth/SessionContext";
import { CallButton } from "../../components/CallButton";
import { Localized } from "../../components/Text";
import { ConsentBanner } from "../../consent/ConsentBanner";
import { finnishPath, languageOfPath, localPath, useLanguage } from "../../i18n/language";
import type { SiteConfig } from "../../seo/config";
import { COMPANY } from "../../seo/structuredData";
import styles from "./layout.module.css";

export { PublicError as ErrorBoundary } from "../../components/PublicError";

/** Palvelut navigaatioon (P6). Sivu näkyy, vaikka valikkoa ei saataisi haettua. */
export async function loader({ url }: LoaderFunctionArgs): Promise<{ services: PublicService[] }> {
  const services = await fetchServices(languageOfPath(url.pathname)).catch(() => []);
  return { services };
}

export default function PublicLayout() {
  const { services } = useLoaderData<typeof loader>();
  const config = useRouteLoaderData<SiteConfig>("root");
  const navigation = useNavigation();
  const { t } = useTranslation();
  const [cookieSettings, setCookieSettings] = useState(false);
  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#sisalto">
        {t("nav.skip")}
      </a>
      <Header services={services} />
      <div className={navigation.state === "loading" ? styles.progress : undefined} />
      <main id="sisalto" className={styles.main}>
        <Outlet />
      </main>
      <Footer onCookieSettings={() => setCookieSettings(true)} />
      {config && (
        <ConsentBanner
          measurementId={config.gaMeasurementId}
          maxAgeDays={config.consentMaxAgeDays}
          reopened={cookieSettings}
          onClose={() => setCookieSettings(false)}
        />
      )}
    </div>
  );
}

function Header({ services }: { services: PublicService[] }) {
  const { t } = useTranslation();
  const lang = useLanguage();
  const { pathname, search } = useLocation();
  const session = useSession();
  const [open, setOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const close = () => {
    setOpen(false);
    setServicesOpen(false);
  };
  const to = (path: string) => localPath(lang, path);
  const other = lang === "fi" ? "en" : "fi";

  return (
    <header className={styles.header}>
      <nav className={styles.nav} aria-label={t("nav.label")}>
        <Link className={styles.logo} to={to("/")} onClick={close}>
          <img
            src="/sivusto/vola-verner-logo.webp"
            alt={t("site.logoAlt")}
            width={444}
            height={157}
          />
        </Link>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls="paavalikko"
          onClick={() => setOpen(!open)}
        >
          {t("nav.menu")}
        </button>
        <ul id="paavalikko" className={`${styles.links} ${open ? styles.open : ""}`}>
          <li>
            <Link to={to("/")} onClick={close}>
              {t("nav.home")}
            </Link>
          </li>
          {services.length > 0 && (
            <li className={styles.services}>
              <button
                type="button"
                aria-expanded={servicesOpen}
                aria-controls="palveluvalikko"
                onClick={() => setServicesOpen(!servicesOpen)}
              >
                {t("nav.services")}
              </button>
              <ul id="palveluvalikko" className={servicesOpen ? styles.open : undefined}>
                {services.map((service) => (
                  <li key={service.slug}>
                    <Link to={to(`/palvelut/${service.slug}`)} onClick={close}>
                      <Localized value={service.title} />
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          )}
          <li>
            <Link to={to("/#kalusto")} onClick={close}>
              {t("nav.fleet")}
            </Link>
          </li>
          <li>
            <Link to={to("/blogi")} onClick={close}>
              {t("nav.blog")}
            </Link>
          </li>
          <li>
            <Link to={to("/tilaa-kyyti")} onClick={close}>
              {t("nav.rideOrder")}
            </Link>
          </li>
          <li>
            <Link to={to("/#yhteystiedot")} onClick={close}>
              {t("nav.contact")}
            </Link>
          </li>
          {session.status === "signedIn" && (
            <li>
              {/* Koko sivun lataus: tilastojen skripti ei saa jatkua hallinnan puolelle. */}
              <Link to="/hallinta" reloadDocument>
                {t("nav.admin")}
              </Link>
            </li>
          )}
          <li>
            <Link
              to={{ pathname: localPath(other, finnishPath(pathname)), search }}
              hrefLang={other}
              lang={other}
              onClick={close}
              aria-label={t("nav.otherLanguage")}
            >
              {other.toUpperCase()}
            </Link>
          </li>
        </ul>
        <div className={styles.call}>
          <CallButton />
        </div>
      </nav>
    </header>
  );
}

function Footer({ onCookieSettings }: { onCookieSettings: () => void }) {
  const { t } = useTranslation();
  const lang = useLanguage();
  return (
    <footer className={styles.footer}>
      <div className={styles.footerContent}>
        <address>
          <strong>{COMPANY.name}</strong>
          <a href={COMPANY.phone.href}>{COMPANY.phone.text}</a>
          <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
        </address>
        <ul>
          <li>
            <Link to={localPath(lang, "/tietosuoja")}>{t("footer.privacy")}</Link>
          </li>
          <li>
            <button type="button" onClick={onCookieSettings}>
              {t("footer.cookies")}
            </button>
          </li>
          <li>
            <Link to="/kirjaudu" reloadDocument>
              {t("footer.staff")}
            </Link>
          </li>
        </ul>
      </div>
    </footer>
  );
}
