import type { Server } from "node:http";
import app from "./app.js";
import config from "./config/index.js";
import { connectDB, disconnectDB } from "./lib/db.js";


const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    const server: Server = app.listen(config.port, () => {
      console.info(
        `Doctor Tracker API listening on http://localhost:${config.port} (${config.node_env})`,
      );
    });

    const shutdown = (signal: string): void => {
      console.info(`${signal} received, shutting down gracefully...`);

      server.close(() => {
        disconnectDB()
          .then(() => {
            console.info("MongoDB connection closed");
            process.exit(0);
          })
          .catch((error: unknown) => {
            console.error("Error while closing MongoDB connection", error);
            process.exit(1);
          });
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start Doctor Tracker API:", error);
    process.exit(1);
  }
};

process.on("unhandledRejection", (reason: unknown) => {
  console.error("Unhandled promise rejection:", reason);
});

void startServer();
