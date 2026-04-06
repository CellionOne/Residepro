import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { authMiddleware } from "./middlewares/authMiddleware";
import router from "./routes";
import paystackWebhookRouter from "./routes/webhook-paystack";
import { logger } from "./lib/logger";
import { auditMutations } from "./middlewares/auditMiddleware";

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
  })
);

app.use(cors({ credentials: true, origin: true }));
app.use(cookieParser());

// Paystack webhook must receive the raw body for HMAC-SHA512 verification.
// Register before express.json() so the body is not yet parsed.
app.use("/api/webhooks/paystack", express.raw({ type: "application/json" }), paystackWebhookRouter);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(authMiddleware);

app.use("/api", auditMutations, router);

export default app;
