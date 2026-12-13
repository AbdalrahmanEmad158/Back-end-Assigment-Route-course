import { z } from "zod";

export const NAME_MIN_LENGTH = 3;
export const NAME_MAX_LENGTH = 20;
export const nameSchema = z.string().trim().min(NAME_MIN_LENGTH).max(NAME_MAX_LENGTH);
export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
export const fcmTokenSchema = z.string().trim().min(1);
