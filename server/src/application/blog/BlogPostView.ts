import type { BlogPost } from "../../domain/blog/BlogPost.js";
import type { Repositories } from "../../domain/ports/UnitOfWork.js";
import type { Language } from "../../domain/shared/Language.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { toImageView, type ImageView } from "../shared/images.js";

/** Postaus sivustolla. Ei kirjoittajan tunnistetta eikä piilotettua nimeä (B10, 006 H13). */
export interface PublicBlogPostView {
  slug: string;
  title: string;
  content: string;
  language: Language;
  byline: string;
  publishedAt: Date;
  editedAt: Date | null;
  image: ImageView<string> | null;
}

/** Postaus hallinnassa. Kirjoittaja näkyy aina (B10). */
export interface BlogPostView extends PublicBlogPostView {
  id: string;
  showAuthorName: boolean;
  authorName: string;
  canEdit: boolean;
  canDelete: boolean;
}

/** Vain kirjoittaja muokkaa (B4). */
export function canEditPost(post: BlogPost, currentUser: CurrentUser): boolean {
  return post.authorId === currentUser.id;
}

/** Kirjoittaja tai SuperAdmin poistaa (B4). */
export function canDeletePost(post: BlogPost, currentUser: CurrentUser): boolean {
  return canEditPost(post, currentUser) || currentUser.role === "SuperAdmin";
}

/** Näkymät hallintaan. */
export async function toBlogPostViews(
  repos: Repositories,
  posts: readonly BlogPost[],
  currentUser: CurrentUser,
  companyName: string,
): Promise<BlogPostView[]> {
  const authorName = await authorNames(repos, posts);
  return posts.map((post) => ({
    ...publicView(post, authorName(post), companyName),
    id: post.id,
    showAuthorName: post.showAuthorName,
    authorName: authorName(post),
    canEdit: canEditPost(post, currentUser),
    canDelete: canDeletePost(post, currentUser),
  }));
}

/** Näkymät sivustolle. */
export async function toPublicBlogPostViews(
  repos: Repositories,
  posts: readonly BlogPost[],
  companyName: string,
): Promise<PublicBlogPostView[]> {
  const authorName = await authorNames(repos, posts);
  return posts.map((post) => publicView(post, authorName(post), companyName));
}

function publicView(post: BlogPost, authorName: string, companyName: string): PublicBlogPostView {
  return {
    slug: post.slug,
    title: post.title,
    content: post.content,
    language: post.language,
    byline: post.byline(authorName, companyName),
    publishedAt: post.publishedAt,
    editedAt: post.editedAt,
    image: toImageView(post.image, post.imageAlt),
  };
}

/** Kirjoittajien nimet, myös poistettujen (B6). */
async function authorNames(
  repos: Repositories,
  posts: readonly BlogPost[],
): Promise<(post: BlogPost) => string> {
  const users = await repos.users.listByIds([...new Set(posts.map((post) => post.authorId))]);
  const names = new Map(users.map((user) => [user.id, user.name]));
  return (post) => {
    const name = names.get(post.authorId);
    if (name === undefined) throw new Error("Postaus viittaa käyttäjään, jota ei ole");
    return name;
  };
}
