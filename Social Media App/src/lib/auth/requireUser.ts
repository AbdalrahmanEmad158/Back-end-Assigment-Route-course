import type { Request } from "express";
import { noTokenProvided } from "../../app/auth/errors";

export function requireUser(req: Request) {
  if (!req.user) throw noTokenProvided;
  return req.user;
}
