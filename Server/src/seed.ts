import bcrypt from "bcryptjs";
import config from "./config/index.js";
import { connectDB, disconnectDB } from "./lib/db.js";
import { User } from "./module/user/user.model.js";

const seedAdmin = async (): Promise<void> => {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Administrator";

  if (!email || !password) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env before seeding",
    );
  }

  if (password.length < 8) {
    throw new Error("ADMIN_PASSWORD must be at least 8 characters");
  }

  const existing = await User.findOne({ email }).select("+password");

  if (existing) {
    existing.name = name;
    existing.role = "admin";
    existing.isEmailVerified = true;
    existing.isActive = true;
    existing.password = await bcrypt.hash(password, config.bcrypt_salt_rounds);
    await existing.save();

    console.info(`Admin updated: ${email}`);
    return;
  }

  await User.create({
    name,
    email,
    password: await bcrypt.hash(password, config.bcrypt_salt_rounds),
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
