import type { ImageStore } from "../../domain/ports/ImageStore.js";
import type { Logger } from "../../domain/ports/Logger.js";
import type { UnitOfWork } from "../../domain/ports/UnitOfWork.js";
import { fail, ok, type Result } from "../../domain/shared/Result.js";
import type { CurrentUser } from "../shared/CurrentUser.js";
import { deleteImageFile } from "../shared/images.js";
import { forbidden } from "../shared/requireSuperAdmin.js";
import { blogPostNotFound } from "./blogPostRules.js";
import { canDeletePost } from "./BlogPostView.js";

/** Poistettava postaus. */
export interface DeletePostCommand {
  currentUser: CurrentUser;
  postId: string;
}

/** Riippuvuudet konstruktorissa. */
export interface DeletePostDeps {
  unitOfWork: UnitOfWork;
  imageStore: ImageStore;
  logger: Logger;
}

/** Use case: kirjoittaja tai SuperAdmin poistaa postauksen ja sen kuvan (B4, B7). */
export class DeletePost {
  constructor(private readonly deps: DeletePostDeps) {}

  async execute(command: DeletePostCommand): Promise<Result<void>> {
    const deleted = await this.deps.unitOfWork.run(
      async ({ blogPosts }): Promise<Result<string | null>> => {
        const post = await blogPosts.findByIdForUpdate(command.postId);
        if (post === null) return blogPostNotFound();
        if (!canDeletePost(post, command.currentUser)) return fail(forbidden());
        await blogPosts.delete(post.id);
        return ok(post.image?.fileName ?? null);
      },
    );
    if (!deleted.ok) return deleted;
    await deleteImageFile(this.deps, deleted.value);
    return ok(undefined);
  }
}
