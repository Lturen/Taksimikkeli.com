import { useTranslation } from "react-i18next";
import type { PublicBlogPost } from "../api/types";
import { Time } from "./Time";

/** Postauksen kirjoittaja, julkaisu- ja muokkausaika (B10, 006 A1). */
export function PostInfo({ post }: { post: PublicBlogPost }) {
  const { t } = useTranslation();
  return (
    <p className="muted">
      {post.byline} · <Time value={post.publishedAt} style="date" />
      {post.editedAt && (
        <>
          {" "}
          · {t("blog.edited")} <Time value={post.editedAt} style="date" />
        </>
      )}
    </p>
  );
}
