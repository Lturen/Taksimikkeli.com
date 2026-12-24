import { useTranslation } from "react-i18next";
import { Link, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { fetchBlog } from "../../api/site";
import type { PublicBlogPost } from "../../api/types";
import { PAGE_PARAMETER, pageNumber, Pagination } from "../../components/Pagination";
import { PostInfo } from "../../components/PostInfo";
import { useLangAttribute } from "../../components/Text";
import { translator } from "../../i18n";
import { languageOfPath, localPath, useLanguage } from "../../i18n/language";
import { configOf, pageMeta, toDescription } from "../../seo/pageMeta";
import styles from "./article.module.css";

export { PublicError as ErrorBoundary } from "../../components/PublicError";

export const loader = ({ url }: LoaderFunctionArgs) => fetchBlog(pageNumber(url.searchParams));

export const meta: MetaFunction<typeof loader> = ({ matches, location }) => {
  const lang = languageOfPath(location.pathname);
  const t = translator(lang);
  const page = pageNumber(new URLSearchParams(location.search));
  return pageMeta(configOf(matches), {
    lang,
    path: page > 1 ? `/blogi?${PAGE_PARAMETER}=${page}` : "/blogi",
    title: page > 1 ? t("blog.metaTitlePage", { page }) : t("blog.metaTitle"),
    description: t("blog.metaDescription"),
  });
};

export default function Blog() {
  const page = useLoaderData<typeof loader>();
  const { t } = useTranslation();
  return (
    <div className={`container ${styles.article}`}>
      <h1>{t("blog.title")}</h1>
      {page.items.length === 0 && <p>{t("blog.empty")}</p>}
      <ul className={styles.list}>
        {page.items.map((post) => (
          <li key={post.slug} className={styles.item}>
            <PostSummary post={post} />
          </li>
        ))}
      </ul>
      <Pagination page={page} />
    </div>
  );
}

function PostSummary({ post }: { post: PublicBlogPost }) {
  const lang = useLanguage();
  const contentLang = useLangAttribute(post.language);
  return (
    <>
      <h2 lang={contentLang}>
        <Link to={localPath(lang, `/blogi/${post.slug}`)}>{post.title}</Link>
      </h2>
      <PostInfo post={post} />
      <p lang={contentLang}>{toDescription(post.content)}</p>
    </>
  );
}
