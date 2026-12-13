import { z } from "zod";
import { Role } from "../enums/role.enums";

export const tokenRoleSchema = z.union([z.enum(Role), z.literal("user"), z.literal("admin")]);

export const tokenPayloadSchema = z.object({
  id: z.string().min(1),
  sub: z.string().min(1),
  role: tokenRoleSchema,
  jti: z.string().min(1),
  exp: z.number(),
  iat: z.number(),
  email: z.string().optional(),
  name: z.string().optional(),
}).refine(({ id, sub }) => id === sub);

export type TokenPayload = z.output<typeof tokenPayloadSchema>;
