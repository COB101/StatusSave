import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { generalLimiter } from "./middlewares/rateLimiter";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

const corsOrigin = process.env.ALLOWED_ORIGIN ?? true;
if (!process.env.ALLOWED_ORIGIN) {
  logger.warn(
    "ALLOWED_ORIGIN is not set — CORS reflecting all origins (dev mode). Set this in production.",
  );
}
app.use(cors({ credentials: true, origin: corsOrigin }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api", generalLimiter);

app.use("/api", router);

export default app;
