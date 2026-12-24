import { useTranslation } from "react-i18next";
import { Link, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { fetchService } from "../../api/site";
import { buttonClass } from "../../components/Button";
import { CallButton } from "../../components/CallButton";
import { ResponsiveImage } from "../../components/ResponsiveImage";
import { Localized, LocalizedParagraphs } from "../../components/Text";
import { languageOfPath, localPath, useLanguage } from "../../i18n/language";
import { configOf, notFoundMeta, pageMeta, toDescription } from "../../seo/pageMeta";
import styles from "./article.module.css";

export { PublicError as ErrorBoundary } from "../../components/PublicError";

export const loader = ({ params, url }: LoaderFunctionArgs) =>
  fetchService(params["slug"] ?? "", languageOfPath(url.pathname));

export const meta: MetaFunction<typeof loader> = ({ loaderData: service, matches, location }) => {
  const lang = languageOfPath(location.pathname);
  if (!service) return notFoundMeta(lang);
  return pageMeta(configOf(matches), {
    lang,
    path: `/palvelut/${service.slug}`,
    title: service.title.text,
    description: toDescription(service.description.text),
    image: service.image?.url,
  });
};

/** Palvelun oma sivu (P6, 007 A13). */
export default function ServicePage() {
  const { title, description, image } = useLoaderData<typeof loader>();
  const { t } = useTranslation();
  const lang = useLanguage();
  return (
    <article className={`container ${styles.article}`}>
      <h1>
        <Localized value={title} />
      </h1>
      {image && (
        <ResponsiveImage
          src={image.url}
          width={image.width}
          height={image.height}
          alt={image.alt?.text ?? title.text}
          lang={image.alt?.lang}
          priority
        />
      )}
      <LocalizedParagraphs value={description} />
      <div className={styles.actions}>
        <CallButton />
        <Link className={buttonClass("secondary")} to={localPath(lang, "/tilaa-kyyti")}>
          {t("nav.rideOrder")}
        </Link>
      </div>
    </article>
  );
}
