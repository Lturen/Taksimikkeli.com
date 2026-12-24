import { useTranslation } from "react-i18next";
import { Link, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from "react-router";
import { fetchBlogPost } from "../../api/site";
import { PostInfo } from "../../components/PostInfo";
import { ResponsiveImage } from "../../components/ResponsiveImage";
import { Paragraphs, useLangAttribute } from "../../components/Text";
import { languageOfPath, localPath, useLanguage } from "../../i18n/language";
import { configOf, notFoundMeta, pageMeta, toDescription } from "../../seo/pageMeta";
import styles from "./article.module.css";

export { PublicError as ErrorBoundary } from "../../components/PublicError";

export const loader = ({ params }: LoaderFunctionArgs) => fetchBlogPost(params["slug"] ?? "");

export const meta: MetaFunction<typeof loader> = ({ loaderData: post, matches, location }) => {
  const lang = languageOfPath(location.pathname);
  if (!post) return notFoundMeta(lang);
  return pageMeta(configOf(matches), {
    lang,
    path: `/blogi/${post.slug}`,
    title: post.title,
    description: toDescription(post.content),
    image: post.image?.url,
    canonicalLang: post.language,
  });
};

/** Postaus kirjoituskielellään (B13). */
export default function BlogPostPage() {
  const post = useLoaderData<typeof loader>();
  const { t } = useTranslation();
  const lang = useLanguage();
  const contentLang = useLangAttribute(post.language);
  return (
    <div className={`container ${styles.article}`}>
      <article lang={contentLang}>
        <h1>{post.title}</h1>
        <div lang={lang}>
          <PostInfo post={post} />
        </div>
        {post.image && (
          <ResponsiveImage
            src={post.image.url}
            width={post.image.width}
            height={post.image.height}
            alt={post.image.alt ?? post.title}
            priority
          />
        )}
        <Paragraphs text={post.content} />
      </article>
      <Link to={localPath(lang, "/blogi")}>{t("blog.back")}</Link>
    </div>
  );
}
