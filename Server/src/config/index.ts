import dotenv from "dotenv";
import path from "node:path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

const nodeEnv = process.env.NODE_ENV ?? "development";
const isProduction = nodeEnv === "production";
const clientUrl =
  process.env.CLIENT_URL ?? process.env.APP_URL ?? "http://localhost:3000";

const parseOrigins = (value: string): string[] =>
  value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

export default {
  node_env: nodeEnv,
  is_production: isProduction,
  port: Number(process.env.PORT ?? 5000),
  app_name: process.env.APP_NAME ?? "Doctor Tracker",

  // Mongo
  database_url: process.env.MONGODB_URI ?? process.env.DATABASE_URL!,
  mongoUri: process.env.MONGODB_URI ?? process.env.DATABASE_URL!,

  // URLs
  app_url: process.env.APP_URL ?? clientUrl,
  clientUrl,
  client_urls: parseOrigins(process.env.CLIENT_URLS || clientUrl),

  // Google sign-in (ID token flow)
  google_client_id: process.env.GOOGLE_CLIENT_ID!,

  // JWT
  jwt_access_secret:
    process.env.JWT_ACCESS_SECRET ?? "doctor-tracker-dev-access-secret",
  jwt_refresh_secret: process.env.JWT_REFRESH_SECRET!,
  jwt_access_expires_in: process.env.JWT_ACCESS_EXPIRES_IN ?? "15m",
  jwt_refresh_expires_in: process.env.JWT_REFRESH_EXPIRES_IN ?? "30d",

  // Cookies
  refresh_cookie_name:
    process.env.REFRESH_COOKIE_NAME ?? "doctor_tracker_refresh",
  /* The API and the web app usually live on different origins in production
     * (e.g. two *.vercel.app subdomains), which the browser treats as
     * cross-site. A "lax" cookie is then never sent and the session cannot be
     * restored on reload, so production defaults to "none" (which requires
     * `secure`, already true there). */
  /* An empty COOKIE_SAME_SITE= in .env must fall back to the default, not
   * to "" — hence the ||, not ??. */
  cookie_same_site: ((process.env.COOKIE_SAME_SITE || "").trim() ||
    (isProduction ? "none" : "lax")) as "lax" | "strict" | "none",

  // Email verification OTP
  email_verification_otp_length: Number(
    process.env.EMAIL_VERIFICATION_OTP_LENGTH ?? 6,
  ),
  email_verification_expires_in_minutes: Number(
    process.env.EMAIL_VERIFICATION_EXPIRES_IN_MINUTES ?? 10,
  ),
  email_verification_max_attempts: Number(
    process.env.EMAIL_VERIFICATION_MAX_ATTEMPTS ?? 5,
  ),
  email_verification_resend_cooldown_seconds: Number(
    process.env.EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS ?? 60,
  ),

  // One-time link lifetimes
  password_reset_expires_in_minutes: Number(
    process.env.PASSWORD_RESET_EXPIRES_IN_MINUTES ?? 60,
  ),

  // Password hashing
  bcrypt_salt_rounds: Number(process.env.BCRYPT_SALT_ROUNDS ?? 10),

  // Redis (reserved for future use: rate limiting / token cache)
  redis_user: process.env.REDIS_USER!,
  redis_password: process.env.REDIS_PASSWORD!,
  redis_host: process.env.REDIS_HOST!,
  redis_port: process.env.REDIS_PORT!,

  // SMTP
  smtp_host: process.env.SMTP_HOST ?? "smtp.gmail.com",
  smtp_port: Number(process.env.SMTP_PORT ?? 587),
  smtp_secure: process.env.SMTP_SECURE === "true",
  smtp_user: process.env.SMTP_USER!,
  smtp_password: process.env.SMTP_PASSWORD!,
  email_sender: process.env.EMAIL_SENDER ?? process.env.SMTP_USER!,
};
