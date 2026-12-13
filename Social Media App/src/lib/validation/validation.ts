import type { RequestHandler } from "express";
import { z } from "zod";
import { isValidObjectId } from "mongoose";
import { AppError } from "../error/error";

export const objectIdSchema = z.string().refine(isValidObjectId, { message: "Invalid id" });

type RequestPart = "body" | "params" | "query";
type Schemas = Partial<Record<RequestPart, z.ZodType>>;
type RequestData = Partial<Record<RequestPart, unknown>>;

function parse<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const errors = result.error.issues.map(({ path, message }) =>
      path.length ? `${path.join(".")}: ${message}` : message
    );
    throw new AppError(errors.join(" - "), 400);
  }
  return result.data;
}

// Controllers receive only parsed sections. Middleware also supports a body schema alone.
export function validate<S extends Schemas>(schemas: S, req: RequestData): z.output<z.ZodObject<S>>;
export function validate(schemas: Schemas | z.ZodType): RequestHandler<unknown>;
export function validate(schemas: Schemas | z.ZodType, req?: RequestData) {
  const shape = schemas instanceof z.ZodType ? { body: schemas } : schemas;
  const schema = z.object(shape);
  if (req) return parse(schema, req);

  const middleware: RequestHandler<unknown> = (request, res, next) => {
    try {
      const data = parse(schema, request);
      if (shape.body) request.body = data.body;
      if (shape.params) request.params = data.params;
      // Express 5 exposes req.query through a read-only getter.
      if (shape.query) res.locals.query = data.query;
    } catch (error) {
      return next(error);
    }
    next();
  };
  return middleware;
}

export default function validateBody<T extends z.ZodType>(schema: T, body: unknown) {
  return parse(schema, body);
}
