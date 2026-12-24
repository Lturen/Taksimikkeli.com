import { z } from "zod";
import type { BlogPostView, PublicBlogPostView } from "../../application/blog/BlogPostView.js";
import type { Page } from "../../application/shared/Page.js";
import { formatDateTime } from "./dateTime.js";

/** Lomakkeen `data`: POST /api/blog-posts. Pituudet tarkistaa Domain (kielto 2). */
export const publishPostSchema = z.object({
  title: z.string(),
  content: z.string(),
  language: z.enum(["fi", "en"]).default("fi"),
  showAuthorName: z.boolean(),
  imageAlt: z
    .string()
    .nullish()
    .transform((value) => value ?? null),
});

/** Lomakkeen `data`: PUT /api/blog-posts/{id}. */
export const editPostSchema = publishPostSchema.extend({
  removeImage: z.boolean().default(false),
});

/** PublicBlogPost (rajapinta.md). Kentät luetellaan, jottei mikään muu vuoda (B10). */
export function toPublicBlogPostResponse(post: PublicBlogPostView, timeZone: string) {
  return {
    slug: post.slug,
    title: post.title,
    content: post.content,
    language: post.language,
    byline: post.byline,
    publishedAt: formatDateTime(post.publishedAt, timeZone),
    editedAt: post.editedAt === null ? null : formatDateTime(post.editedAt, timeZone),
    image: post.image,
  };
}

/** BlogPost (rajapinta.md). */
export function toBlogPostResponse(post: BlogPostView, timeZone: string) {
  return {
    ...toPublicBlogPostResponse(post, timeZone),
    id: post.id,
    showAuthorName: post.showAuthorName,
    authorName: post.authorName,
    canEdit: post.canEdit,
    canDelete: post.canDelete,
  };
}

/** Sivutettu vastaus, jonka rivit muunnetaan annetulla funktiolla. */
export function toPageResponse<T, R>(page: Page<T>, toItem: (item: T) => R): Page<R> {
  const { items, page: number, pageSize, total } = page;
  return { items: items.map(toItem), page: number, pageSize, total };
}
