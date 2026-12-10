import bcrypt from "bcryptjs";
import config from "./config/index.js";
import { connectDB, disconnectDB } from "./lib/db.js";
import { User } from "./module/user/user.model.js";

/**
 * Seeds (or repairs) an admin account.
 *
 * Values come from the environment, or from CLI flags which win over it:
 *
 *   npm run seed
 *   npm run seed -- --email admin@example.com --password Secret123 --name "Ada"
 *
 * Re-running is safe: an existing account with that email is promoted to
 * admin, marked verified and given the new password.
 */
const readFlags = (argv: string[]): Record<string, string> => {
  const flags: Record<string, string> = {};

  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];

    if (!arg?.startsWith("--")) {
      continue;
    }

    const key = arg.slice(2);
    const value = argv[index + 1];

    if (value && !value.startsWith("--")) {
      flags[key] = value;
      index++;
    }
  }

  return flags;
};

const seedAdmin = async (): Promise<void> => {
  const flags = readFlags(process.argv.slice(2));

  const email = (flags.email ?? process.env.ADMIN_EMAIL)?.trim().toLowerCase();
  const password = flags.password ?? process.env.ADMIN_PASSWORD;
  const name = (flags.name ?? process.env.ADMIN_NAME)?.trim() || "Administrator";

  if (!email || !password) {
    throw new Error(
      "Provide --email and --password, or set ADMIN_EMAIL and ADMIN_PASSWORD in .env",
    );
  }

  if (password.length < 8) {
    throw new Error("The admin password must be at least 8 characters");
  }

  const hashed = await bcrypt.hash(password, config.bcrypt_salt_rounds);
  const existing = await User.findOne({ email }).select("+password");

  if (existing) {
    existing.name = name;
    existing.role = "admin";
    existing.isEmailVerified = true;
    existing.isActive = true;
    existing.password = hashed;
    await existing.save();

    console.info(`Admin updated: ${email}`);
    return;
  }

  await User.create({
    name,
    email,
    password: hashed,
    role: "admin",
    isEmailVerified: true,
    isActive: true,
  });

  console.info(`Admin created: ${email}`);
};

const run = async (): Promise<void> => {
  try {
    await connectDB();
    await seedAdmin();
  } catch (error) {
    console.error("Failed to seed admin:", error);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
};

void run();
