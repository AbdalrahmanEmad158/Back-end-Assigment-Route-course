import { TUserPayload } from "../interface/userPayload.interface";

export {};

declare module "express-serve-static-core" {
  interface Request {
    user?: TUserPayload;
  }
}
