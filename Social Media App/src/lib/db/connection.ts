import mongoose from "mongoose";
import { userModel } from "../../app/user/model/user.model.js";
import { logger } from "../../pkg/logger/logger";
import { env } from "../confiq/env";

export async function connectDB(): Promise<void> {
  const databaseUrl = env.db.atlas.url || env.db.url;

  try {
    await mongoose.connect(databaseUrl);
    await userModel.syncIndexes();
    logger.info("MongoDB connected successfully");
  } catch (error) {
    logger.error("MongoDB connection failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    throw new Error("Failed to connect to MongoDB", { cause: error });
  }
}
