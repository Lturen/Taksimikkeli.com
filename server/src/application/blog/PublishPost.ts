import { BlogPost } from "../../domain/blog/BlogPost.js";
import type { StoredImage } from "../../domain/blog/Image.js";
import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { ok, type Result } from "../../domain/shared/Result.js";
import { Slug } from "../../domain/shared/Slug.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { checkUpload, freeImageFileName, withNewImage } from "../shared/images.js";
import { blogPostLimits, type BlogPostInput } from "./blogPostRules.js";
import { toBlogPostViews, type BlogPostView } from "./BlogPostView.js";

/** Uusi postaus. Kirjoittaja on aina kutsuja (B5). */
export interface PublishPostCommand extends BlogPostInput {
  currentUser: CurrentUser;
}

/** Riippuvuudet konstruktorissa. */
export interface PublishPostDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
  imageStore: ImageStore;
  logger: Logger;
}

/** Use case: kuka tahansa kirjautunut julkaisee postauksen (B1–B3, B5, B9–B13). */
export class PublishPost {
  constructor(private readonly deps: PublishPostDeps) {}

  async execute(command: PublishPostCommand): Promise<Result<BlogPostView>> {
    const { unitOfWork, clock, settings, imageStore } = this.deps;
    const { currentUser, title, content, language, showAuthorName } = command;
    const { image: bytes = null, imageAlt = null } = command;
    const now = clock.now();
    if (bytes !== null) {
      const allowed = await checkUpload(imageStore, bytes, settings.imageMaxBytes);
      if (!allowed.ok) return allowed;
    }

    return withNewImage(this.deps, (store) =>
      unitOfWork.run(async (repos) => {
        const wanted = Slug.fromTitle(title);
        const taken = await repos.blogPosts.listSlugsStartingWith(wanted.value);
        const slug = wanted.nextFree(taken).value;

        let image: StoredImage | null = null;
        if (bytes !== null) {
          const stored = await store(
            await freeImageFileName(repos.blogPosts, "blogi", slug, 1),
            bytes,
          );
          if (!stored.ok) return stored;
          image = stored.value;
        }

        const post = BlogPost.publish(
          {
            id: repos.blogPosts.nextId(),
            authorId: currentUser.id,
            slug,
            title,
            content,
            language,
            showAuthorName,
            image,
            imageAlt,
          },
          blogPostLimits(settings),
          now,
        );
        if (!post.ok) return post;
        const added = await repos.blogPosts.add(post.value);
        if (!added.ok) return added;
        const [view] = await toBlogPostViews(
          repos,
          [post.value],
          currentUser,
          settings.companyName,
        );
        return ok(view as BlogPostView);
      }),
    );
  }
}
