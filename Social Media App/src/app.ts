import "reflect-metadata";
import express from "express";
import cookieParser from'cookie-parser';
import appRouter from "./route";
import helmet from "helmet";
import cors from "cors";
import { globalErrorHandler, invalidRouteErrorHandler } from "./lib/error/error.handler";
import CorrelationId from "./pkg/correlation/correlationId"
import { limiter } from "./lib/rateLimiting/rateLimiting.middleWare";

export function createApp() {
  const app = express();
  
  app.use(helmet())
  app.use(cors())
  app.use(express.json());
  app.use(cookieParser())
  app.use(CorrelationId);
  
app.get('/health', (req, res) => {
    console.log(`Hit on port: ${process.env.PORT}`);
    res.status(200).json({ status: 'ok', port: process.env.PORT });
});

  app.use('/api', appRouter);
  app.use(invalidRouteErrorHandler);
app.use(globalErrorHandler);

  return app;
}