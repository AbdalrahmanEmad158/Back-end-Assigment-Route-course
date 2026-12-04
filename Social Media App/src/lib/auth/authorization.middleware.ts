import { NextFunction, Request, Response } from "express";
import { AppError } from "../error/error.js";
import { roleEnums } from "../enums/role.enums.js";

export const authorizationMiddleWare = (allowedRoles: (roleEnums | string)[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const role = req?.user?.role;
    if (!allowedRoles.includes(role as roleEnums | string)) {
      throw new AppError("you donot have permission to access this resourse", 403);
    }
    next();
  };
};