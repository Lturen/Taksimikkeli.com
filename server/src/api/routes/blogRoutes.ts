import { Router } from "express";
import type { GetCurrentUser } from "../../application/auth/GetCurrentUser.js";
import type { DeletePost } from "../../application/blog/DeletePost.js";
import type { EditPost } from "../../application/blog/EditPost.js";
import type { ListPosts } from "../../application/blog/ListPosts.js";
import type { PublishPost } from "../../application/blog/PublishPost.js";
import {
  editPostSchema,
  publishPostSchema,
  toBlogPostResponse,
  toPageResponse,
} from "../contracts/blogContracts.js";
import { pageQuerySchema } from "../contracts/pageQuery.js";
import { sendViolation } from "../errors/sendViolation.js";
import { authenticate, currentUserOf } from "../middleware/authenticate.js";
import { sendInvalidRequest } from "../middleware/errorHandler.js";
import { formData, formImage, imageForm } from "../middleware/imageForm.js";

/** Blogin hallinta /api/blog-posts (speksi 006). Oikeuden tarkistaa use case (kielto 1). */
export function blogRoutes(deps: {
  getCurrentUser: GetCurrentUser;
  listPosts: ListPosts;
  publishPost: PublishPost;
  editPost: EditPost;
  deletePost: DeletePost;
  imageMaxBytes: number;
  timeZone: string;
}): Router {
  const router = Router();
  router.use(authenticate(deps.getCurrentUser));
  const form = imageForm(deps.imageMaxBytes);

  router.get("/", async (req, res) => {
    const parsed = pageQuerySchema.safeParse(req.query);
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.listPosts.execute({
      currentUser: currentUserOf(res),
      page: parsed.data.page,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res
      .status(200)
      .json(toPageResponse(result.value, (post) => toBlogPostResponse(post, deps.timeZone)));
  });

  router.post("/", form, async (req, res) => {
    const parsed = publishPostSchema.safeParse(formData(req));
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.publishPost.execute({
      currentUser: currentUserOf(res),
      ...parsed.data,
      image: formImage(req),
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(201).json(toBlogPostResponse(result.value, deps.timeZone));
  });

  router.put("/:id", form, async (req, res) => {
    const parsed = editPostSchema.safeParse(formData(req));
    if (!parsed.success) return sendInvalidRequest(res);

    const result = await deps.editPost.execute({
      currentUser: currentUserOf(res),
      postId: String(req.params["id"]),
      ...parsed.data,
      image: formImage(req),
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(200).json(toBlogPostResponse(result.value, deps.timeZone));
  });

  router.delete("/:id", async (req, res) => {
    const result = await deps.deletePost.execute({
      currentUser: currentUserOf(res),
      postId: req.params.id,
    });
    if (!result.ok) return sendViolation(res, result.error);
    return res.status(204).end();
  });

  return router;
}
