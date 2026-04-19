const AppError = require("../utils/AppError");

const buckets = new Map();

const rateLimiter = ({
  windowMs = 60 * 1000,
  maxRequests = 20
} = {}) => {
  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const cutoff = now - windowMs;

    const recentRequests = (buckets.get(key) || []).filter(
      (timestamp) => timestamp > cutoff
    );

    recentRequests.push(now);
    buckets.set(key, recentRequests);

    if (recentRequests.length > maxRequests) {
      return next(
        new AppError("Too many requests, please try again later", 429, {
          windowMs,
          maxRequests
        })
      );
    }

    res.setHeader("X-RateLimit-Limit", String(maxRequests));
    res.setHeader(
      "X-RateLimit-Remaining",
      String(Math.max(maxRequests - recentRequests.length, 0))
    );

    next();
  };
};

rateLimiter.reset = () => {
  buckets.clear();
};

module.exports = rateLimiter;
