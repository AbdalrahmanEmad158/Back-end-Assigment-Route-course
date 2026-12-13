import { z } from "zod";
import { objectIdSchema } from "../../../lib/validation/validation";
import { fcmTokenSchema } from "./user.rules";

export const sendNotificationSchema = z.object({
  userId: objectIdSchema,
  title: z.string().trim().min(1),
  body: z.string().trim().min(1),
});

export const saveFcmTokenSchema = z.object({ fcmToken: fcmTokenSchema });

export const presignedUrlSchema = z.object({
  fileName: z.string().trim().min(1),
  contentType: z.string().trim().min(1),
});
