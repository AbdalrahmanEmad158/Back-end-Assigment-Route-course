import { AppError } from "../../lib/error/error.js";

export const userNotFound = new AppError('User Not Exists.', 404);
export const userAlreadyExists = new AppError('User Already Exists.', 409);

export const userAlreadyVerified =  new AppError('User Already Verified.', 400);
export const userNotVerified = new AppError('user Not Verified', 403);

export const userCreationFailed = new AppError('Failed to create user',400)
export const emailIsRequired = new AppError('Email is required',400)
