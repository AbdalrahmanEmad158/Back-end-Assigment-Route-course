import { Router } from "express";
import { authGuard } from "../../lib/auth/guard";
import container from "../../lib/di/container";
import { TOKENS } from "../../lib/di/tokens";
import { commentRouter } from "../comment/comment.route";
import type { PostController } from "./controller/post.controller";
import {
  checkPostAccess,
  handlePostError,
  uploadPostImage,
} from "./middleware/post.middleware";

const postController = container.resolve<PostController>(TOKENS.PostController);
export const postRouter: Router = Router();

postRouter.use(authGuard, checkPostAccess);
postRouter.use("/:postId/comment", commentRouter);

postRouter.post(
  "/",
  uploadPostImage,
  postController.createPost
);

postRouter.get("/", postController.getPosts);

postRouter.get("/:postId", postController.getPostById);

postRouter.patch(
  "/:postId",
  uploadPostImage,
  postController.updatePost
);

postRouter.delete("/:postId", postController.deletePost);

postRouter.use(handlePostError);
