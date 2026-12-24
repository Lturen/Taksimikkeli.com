import { useTranslation } from "react-i18next";
import type { MetaFunction } from "react-router";
import { Paragraphs } from "../../components/Text";
import { translator } from "../../i18n";
import { languageOfPath } from "../../i18n/language";
import { configOf, pageMeta } from "../../seo/pageMeta";
import styles from "./article.module.css";

export { PublicError as ErrorBoundary } from "../../components/PublicError";

export const meta: MetaFunction = ({ matches, location }) => {
  const lang = languageOfPath(location.pathname);
  const t = translator(lang);
  return pageMeta(configOf(matches), {
    lang,
    path: "/tietosuoja",
    title: t("privacy.title"),
    description: t("privacy.metaDescription"),
  });
};

const SECTIONS = [
  "controller",
  "data",
  "purpose",
  "retention",
  "recipients",
  "cookies",
  "rights",
] as const;

/** Tietosuojaseloste käännöstiedostosta (010 O7, R9, A14, A80). */
export default function Privacy() {
  const { t } = useTranslation();
  return (
    <article className={`container ${styles.article}`}>
      <h1>{t("privacy.title")}</h1>
      {SECTIONS.map((section) => (
        <section key={section}>
          <h2>{t(`privacy.${section}.title`)}</h2>
          <Paragraphs text={t(`privacy.${section}.text`)} />
        </section>
      ))}
    </article>
  );
}
