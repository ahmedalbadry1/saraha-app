import rateLimit from "express-rate-limit";
import { cs } from "../service/index.js";
import { exeption } from "../utils/index.js";

export const createRateLimiter = ({
  windowMs = 60 * 1000,
  limit = 5,
  skipSuccessfulRequests = false,
  prefix = "rl",
} = {}) => {
  const ttlSeconds = Math.ceil(windowMs / 1000);

  return rateLimit({
    windowMs,
    limit,
    legacyHeaders: false,
    standardHeaders: "draft-8",
    skipSuccessfulRequests,
    validate: { keyGeneratorIpFallback: false },
    keyGenerator: (req) => {
      const forwarded = req.headers["x-forwarded-for"];
      const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(",")[0]?.trim()) || req.ip;
      return `${prefix}:${ip}:${req.baseUrl}${req.path}`;
    },
    handler: () => {
      exeption.TooManyRequests("Too many requests, please try again later.");
    },
    store: {
      async increment(storeKey) {
        const totalHits = await cs.incrBy({ key: storeKey, increment: 1 });
        if (totalHits === 1) {
          await cs.expire({ key: storeKey, ttl: ttlSeconds });
        }
        const ttl = await cs.ttl({ key: storeKey });
        const resetTime = ttl > 0 ? new Date(Date.now() + ttl * 1000) : new Date(Date.now() + windowMs);
        return { totalHits, resetTime };
      },
      async decrement(storeKey) {
        await cs.incrBy({ key: storeKey, increment: -1 });
      },
      async resetKey(storeKey) {
        await cs.del({ keys: storeKey });
      },
    },
  });
};
