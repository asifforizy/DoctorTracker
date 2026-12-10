import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Application, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";
import config from "./config/index.js";
import analyticsRoutes from "./module/analytics/analytics.route.js";
import authRoutes from "./module/auth/auth.route.js";
import doctorRoutes from "./module/doctor/doctor.route.js";
import patientRoutes from "./module/patient/patient.route.js";
import { notFound } from "./middleware/notFound.js";
import { globalErrorHandler } from "./middleware/globalErrorHandler.js";


const app: Application = express();

/* Behind a reverse proxy (Vercel, Render, nginx…) the client IP and protocol
 * arrive in X-Forwarded-*; without this, rate limiting would bucket every
 * visitor under the proxy's address. */
app.set("trust proxy", 1);

const allowedOrigins = config.is_production
  ? config.client_urls
  : Array.from(
      new Set([
        ...config.client_urls,
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001",
      ]),
    );

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(morgan(config.node_env === "production" ? "combined" : "dev"));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      statusCode: 429,
      message: "Too many requests, please try again later",
    },
  }),
);

// Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/doctors", doctorRoutes);
app.use("/api/v1/patients", patientRoutes);
app.use("/api/v1/analytics", analyticsRoutes);


app.get("/", (_req: Request, res: Response) => {
  res.send("Doctor Tracker server is running");
});



app.use(notFound);
app.use(globalErrorHandler);

export default app;
