import mongoose from "mongoose";
import config from "../config/index.js";

export const connectDB = async (): Promise<void> => {
  mongoose.set("strictQuery", true);

  const connection = await mongoose.connect(config.mongoUri);

  console.info(
    `MongoDB connected: ${connection.connection.host}/${connection.connection.name}`,
  );
};

export const disconnectDB = async (): Promise<void> => {
  await mongoose.connection.close();
};
