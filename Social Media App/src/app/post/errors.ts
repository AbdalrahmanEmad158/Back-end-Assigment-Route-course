import { AppError } from "../../lib/error/error";

export const postNotFound = new AppError("Post not found", 404);
export const notPostOwner = new AppError("Only the post author can modify this post", 403);
export const emptyPost = new AppError("Provide text or an image", 400);
export const emptyUpdate = new AppError("Provide at least one change", 400);
export const conflictingImage = new AppError("Cannot upload and remove an image together", 400);
export const invalidImage = new AppError("Provide one valid JPEG or PNG image", 400);
export const imageTooLarge = new AppError("Image exceeds 5 MB", 413);
export const imageUnavailable = new AppError("Post image storage unavailable", 502);
export const postChanged = new AppError("Post changed. Reload and try again", 409);
export const postNotCreated = new AppError("error when post create", 409);

