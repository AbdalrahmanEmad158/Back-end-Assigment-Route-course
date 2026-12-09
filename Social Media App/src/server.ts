import { createApp } from "./app";
import http from "node:http";
import mongoose from "mongoose";



import dotenv from "dotenv";
dotenv.config();
import { logger } from "./pkg/logger/logger";
import { connectDB } from "./lib/db/connection";
import {env} from "./lib/confiq/env";
import { redisConnection } from "./lib/cacheRedis/redisClient";
import {initnodemailer} from "./lib/notification/init";

const app = createApp();

const server = http.createServer(app);

async function startServer()
{
  try {
      await connectDB();
       server.listen(process.env.PORT||env.port, () => {
      logger.info(`Server is running on port ${process.env.PORT||env.port}`);
    }
)
    await redisConnection() 
    await initnodemailer.nodeMailerConnection()
  }
  catch (error) {
    logger.error("Error starting server:", {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }
}


async function shutDown() {

  try {
    logger.info("Shutting down server...");
      await mongoose.disconnect();
    server.close(()=>{process.exit(0)})
  }
    catch (error) {
    logger.error("Error shutting down server:", {
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
    }
    
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
startServer()
