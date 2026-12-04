import { z } from "zod";
import { AppError } from "../error/error";

export default function validateBody(dto: any, body: unknown): any {
  const result = z.safeParse(dto, body);
  if (result.success == false) {
  const errMessages = result.error.issues.map(issue =>`${String(issue.path[0])} : ${issue.message}`)
  throw new AppError(errMessages.join(' , '),400)
  }
  return result.data;
}