import { useTranslation } from "react-i18next";
import { Link, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { fetchHome } from "../../api/site";
import type { FleetCard, PublicAnnouncement, PublicService } from "../../api/types";
import { buttonClass } from "../../components/Button";
import { CallButton } from "../../components/CallButton";
import { ResponsiveImage } from "../../components/ResponsiveImage";
import { Localized, LocalizedParagraphs } from "../../components/Text";
import { translator } from "../../i18n";
import { languageOfPath, localPath, useLanguage } from "../../i18n/language";
import { configOf, pageMeta } from "../../seo/pageMeta";
import { COMPANY } from "../../seo/structuredData";
import styles from "./home.module.css";

export { PublicError as ErrorBoundary } from "../../components/PublicError";

export const loader = ({ url }: LoaderFunctionArgs) => fetchHome(languageOfPath(url.pathname));

export const meta: MetaFunction<typeof loader> = ({ matches, location }) => {
  const lang = languageOfPath(location.pathname);
  const t = translator(lang);
  return pageMeta(configOf(matches), {
    lang,
    path: "/",
    title: t("home.metaTitle"),
    description: t("home.metaDescription"),
  });
};

const FAQ = ["order", "price", "kela", "advance", "card", "outside", "childSeat"] as const;

/** Etusivu: osiot järjestyksessä 010 O3. */
export default function Home() {
  const { announcements, services, fleet } = useLoaderData<typeof loader>();
  return (
    <>
      {announcements.length > 0 && <Announcements items={announcements} />}
      <Intro />
      <Services items={services} />
      <Driver />
      <Fleet items={fleet} />
      <Faq />
      <Contact />
    </>
  );
}

function Announcements({ items }: { items: PublicAnnouncement[] }) {
  const { t } = useTranslation();
  return (
    <section className={styles.announcements} aria-label={t("home.announcements")}>
      <div className="container">
        {items.map((item, index) => (
          <article key={index}>
            <h2>
              <Localized value={item.title} />
            </h2>
            <LocalizedParagraphs value={item.content} />
          </article>
        ))}
      </div>
    </section>
  );
}

function Intro() {
  const { t } = useTranslation();
  const lang = useLanguage();
  return (
    <section className={styles.dark}>
      <div className={`container ${styles.split} ${styles.hero}`}>
        <div className={styles.introText}>
          <h1>{t("home.title")}</h1>
          <p>{t("home.intro")}</p>
          <div className={styles.actions}>
            <CallButton />
            <Link className={buttonClass("onDark")} to={localPath(lang, "/tilaa-kyyti")}>
              {t("nav.rideOrder")}
            </Link>
          </div>
        </div>
        <ResponsiveImage
          src="/sivusto/taksi-mikkeli-mercedes.webp"
          alt={t("home.carAlt")}
          width={652}
          height={651}
          priority
        />
      </div>
    </section>
  );
}

function Services({ items }: { items: PublicService[] }) {
  const { t } = useTranslation();
  const lang = useLanguage();
  return (
    <section className={`container ${styles.section}`}>
      <h2>{t("home.services")}</h2>
      {items.length === 0 && <p>{t("home.noServices")}</p>}
      <ul className={styles.cards}>
        {items.map((service) => (
          <li key={service.slug} className={`${styles.card} ${styles.linkCard}`}>
            {service.image && (
              <ResponsiveImage
                src={service.image.url}
                width={service.image.width}
                height={service.image.height}
                alt={service.image.alt?.text ?? ""}
                lang={service.image.alt?.lang}
              />
            )}
            <h3>
              <Link to={localPath(lang, `/palvelut/${service.slug}`)}>
                <Localized value={service.title} />
              </Link>
            </h3>
            <div className={styles.excerpt}>
              <LocalizedParagraphs value={service.description} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Driver() {
  const { t } = useTranslation();
  return (
    <section className={styles.light}>
      <div className={`container ${styles.split}`}>
        <ResponsiveImage
          src="/sivusto/kuljettaja-mikko-muttilainen.webp"
          alt={t("home.driverAlt")}
          width={688}
          height={692}
        />
        <div>
          <h2>{t("home.driver")}</h2>
          <p className={styles.quote}>{t("home.driverText")}</p>
          <p>{t("home.driverValues")}</p>
          <h3>{COMPANY.driver}</h3>
        </div>
      </div>
    </section>
  );
}

function Fleet({ items }: { items: FleetCard[] }) {
  const { t } = useTranslation();
  return (
    <section id="kalusto" className={`container ${styles.section}`}>
      <h2>{t("home.fleet")}</h2>
      {items.length === 0 && <p>{t("home.noFleet")}</p>}
      <ul className={`${styles.cards} ${styles.fleet}`}>
        {items.map((car) => (
          <li key={car.taxiNumber} className={styles.card}>
            {car.image && (
              <ResponsiveImage
                src={car.image.url}
                width={car.image.width}
                height={car.image.height}
                alt={car.image.alt?.text ?? car.name}
                lang={car.image.alt?.lang}
              />
            )}
            <h3>{car.name}</h3>
            <p>{t("home.seats", { count: car.seats })}</p>
            <p className={styles.taxiNumber}>{t("home.taxiNumber", { number: car.taxiNumber })}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Faq() {
  const { t } = useTranslation();
  return (
    <section className={styles.light}>
      <div className={`container ${styles.faq}`}>
        <h2>{t("faq.title")}</h2>
        <div>
          {FAQ.map((key) => (
            <details key={key} className={styles.question}>
              <summary>{t(`faq.${key}.question`)}</summary>
              <p>{t(`faq.${key}.answer`)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const { t } = useTranslation();
  const lang = useLanguage();
  return (
    <section id="yhteystiedot" className={styles.dark}>
      <div className={`container ${styles.contactArea}`}>
        <div>
          <h2>{t("contact.title")}</h2>
          <a
            className={styles.bigPhone}
            href={COMPANY.phone.href}
            aria-label={t("call.label", { phone: COMPANY.phone.text })}
          >
            {COMPANY.phone.text}
          </a>
          <div className={styles.actions}>
            <Link className={buttonClass("onDark")} to={localPath(lang, "/tilaa-kyyti")}>
              {t("nav.rideOrder")}
            </Link>
          </div>
        </div>
        <div>
          <dl className={styles.contact}>
            <dt>{t("contact.company")}</dt>
            <dd>{COMPANY.name}</dd>
            <dt>{t("contact.phone")}</dt>
            <dd>
              <a href={COMPANY.phone.href}>{COMPANY.phone.text}</a>
            </dd>
            <dt>{t("contact.email")}</dt>
            <dd>
              <a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a>
            </dd>
            <dt>{t("contact.kela")}</dt>
            <dd>
              <a href={COMPANY.kelaPhone.href}>{COMPANY.kelaPhone.text}</a> {t("contact.kelaFree")}
            </dd>
          </dl>
          <Link to={localPath(lang, "/tietosuoja")}>{t("footer.privacy")}</Link>
        </div>
      </div>
    </section>
  );
}
