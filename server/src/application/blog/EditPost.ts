import type { StoredImage } from "../../domain/blog/Image.js";
import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { Settings } from "../../domain/ports/Settings.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import type { Clock } from "../../domain/shared/Clock.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { forbidden } from "../shared/requireSuperAdmin.js";
import { checkUpload, deleteImageFile, freeImageFileName, withNewImage } from "../shared/images.js";
import { blogPostLimits, blogPostNotFound, type BlogPostInput } from "./blogPostRules.js";
import { canEditPost, toBlogPostViews, type BlogPostView } from "./BlogPostView.js";

/** Postauksen uudet tiedot. Ilman kuvaa ja `removeImage`-valintaa nykyinen kuva säilyy. */
export interface EditPostCommand extends BlogPostInput {
  currentUser: CurrentUser;
  postId: string;
  removeImage?: boolean;
}

/** Riippuvuudet konstruktorissa. */
export interface EditPostDeps {
  unitOfWork: UnitOfWork;
  clock: Clock;
  settings: Settings;
  imageStore: ImageStore;
  logger: Logger;
}

/**
 * Use case: kirjoittaja muokkaa omaa postaustaan (B4). Vanha kuvatiedosto poistetaan vasta, kun
 * muutos on tallessa, jottei epäonnistunut muokkaus vie kuvaa (B7).
 */
export class EditPost {
  constructor(private readonly deps: EditPostDeps) {}

  async execute(command: EditPostCommand): Promise<Result<BlogPostView>> {
    const { unitOfWork, clock, settings, imageStore } = this.deps;
    const { currentUser, postId, title, content, language, showAuthorName } = command;
    const { image: bytes = null, imageAlt = null, removeImage = false } = command;
    const now = clock.now();
    if (bytes !== null) {
      const allowed = await checkUpload(imageStore, bytes, settings.imageMaxBytes);
      if (!allowed.ok) return allowed;
    }

    let replaced: string | null = null;
    const result = await withNewImage(this.deps, (store) =>
      unitOfWork.run(async (repos) => {
        const post = await repos.blogPosts.findByIdForUpdate(postId);
        if (post === null) return blogPostNotFound();
        if (!canEditPost(post, currentUser)) return fail(forbidden());

        const previous = post.image;
        let image: StoredImage | null = removeImage ? null : previous;
        if (bytes !== null) {
          const fileName = await freeImageFileName(
            repos.blogPosts,
            "blogi",
            post.slug,
            post.nextImageNumber,
          );
          const stored = await store(fileName, bytes);
          if (!stored.ok) return stored;
          image = stored.value;
        }

        const edited = post.edit(
          { title, content, language, showAuthorName, image, imageAlt },
          blogPostLimits(settings),
          now,
        );
        if (!edited.ok) return edited;
        const saved = await repos.blogPosts.save(post);
        if (!saved.ok) return saved;
        if (previous !== null && previous.fileName !== image?.fileName) {
          replaced = previous.fileName;
        }
        const [view] = await toBlogPostViews(repos, [post], currentUser, settings.companyName);
        return ok(view as BlogPostView);
      }),
    );
    if (result.ok) await deleteImageFile(this.deps, replaced);
    return result;
  }
}
