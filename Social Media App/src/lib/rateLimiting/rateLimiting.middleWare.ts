import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { AppError } from "../error/error";
import { redisClient, redisConnection } from "../cacheRedis/redisClient";
import { toMs } from "../../pkg/utils/time.js";


const countryLimits: Record<string, number> = {
  EG: 5,
  US: 4,
};

async function getCountryCode(ip: string): Promise<string> {
  if (ip === "127.0.0.1" || ip === "::1") {
    return "EG";
  }

  try {
    const response = await fetch(
      `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=countryCode`,
      { signal: AbortSignal.timeout(1_000) },
    );

    if (!response.ok) {
      return "UNKNOWN";
    }

    const data: unknown = await response.json();
    return data && typeof data === "object" && "countryCode" in data && typeof data.countryCode === "string"
      ? data.countryCode : "UNKNOWN";
  } catch {
    return "UNKNOWN";
  }
}

export const limiter = rateLimit({
  windowMs: toMs(2, "m"),
  limit: async (req) => countryLimits[await getCountryCode(req.ip??"")] ?? 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(new AppError("Too many requests. Please try again later.", 429));
  },
  keyGenerator: (req) => `${ipKeyGenerator(req.ip??"")}:${req.baseUrl}${req.path}`,
  store: new RedisStore({
    sendCommand: async (...args: string[]) => {
     
      return redisClient.sendCommand(args);
    },
  }),
});
