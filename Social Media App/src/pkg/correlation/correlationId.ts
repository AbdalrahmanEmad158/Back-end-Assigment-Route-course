import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export default function correlationId(req: Request,res: Response,next: NextFunction,): void {
  const requestCorrelationId = req.get("X-Correlation-ID");
  const id = requestCorrelationId || randomUUID();

  req.correlationId = id;
  res.setHeader("X-Correlation-ID", id);
  next();
}
