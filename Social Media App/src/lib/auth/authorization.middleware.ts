import { NextFunction, Request, Response } from "express";
import { AppError } from "../error/error.js";
import { Role } from "../enums/role.enums.js";

export const authorizeRoles = (allowedRoles: (Role | string)[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const role = req?.user?.role;
    if (role === undefined || !allowedRoles.includes(role)) {
      throw new AppError("you donot have permission to access this resourse", 403);
    }
    next();
  };
};
