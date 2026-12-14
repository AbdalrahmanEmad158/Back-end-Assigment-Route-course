import { Router } from "express";
import container from "../../lib/di/container";
import { TOKENS } from "../../lib/di/tokens";
import type { CommentController } from "./controller/comment.controller";

const commentController = container.resolve<CommentController>(TOKENS.CommentController);
export const commentRouter: Router = Router({ mergeParams: true });

commentRouter.post("/", commentController.createComment);
commentRouter.get("/", commentController.getComments);
commentRouter.get("/:commentId", commentController.getCommentById);
commentRouter.get("/:commentId/replies", commentController.getReplies);
commentRouter.patch("/:commentId", commentController.updateComment);
commentRouter.delete("/:commentId", commentController.deleteComment);
