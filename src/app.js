require("dotenv").config();

const express = require("express");

const logger = require("./middleware/logger");
const rateLimiter = require("./middleware/rateLimiter");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");
const routes = require("./routes");

const app = express();

app.disable("x-powered-by");
app.use(
  express.json({
    limit: "1mb",
    verify: (req, res, buffer) => {
      req.rawBody = buffer;
    }
  })
);
app.use(logger);
app.use(rateLimiter());
app.use("/", routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
