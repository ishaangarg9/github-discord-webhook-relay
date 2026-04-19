const logger = (req, res, next) => {
  const startedAt = process.hrtime.bigint();

  res.on("finish", () => {
    const elapsedNs = process.hrtime.bigint() - startedAt;
    const durationMs = Number(elapsedNs / 1000000n);
    const ip = req.ip || req.socket?.remoteAddress || "unknown";

    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms - ${ip}`
    );
  });

  next();
};

module.exports = logger;
