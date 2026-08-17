// import { env } from "./config/env";
// import app from "./app";
// import { prisma } from "./config/prisma";

// const startServer = async () => {
//   try {
//     await prisma.$connect();
//     console.log("Database connected successfully");

//     app.listen(env.port, () => {
//       console.log(`Server running on http://localhost:${env.port}`);
//     });
//   } catch (error) {
//     console.error("Failed to start server", error);
//     process.exit(1);
//   }
// };

// startServer();


import { env } from "./config/env";
import app from "./app";
import { prisma } from "./config/prisma";

const PORT = Number(process.env.PORT) || env.port || 5000;
const HOST = "0.0.0.0";

const startServer = async () => {
  try {
    // Connect to database before starting the HTTP server
    await prisma.$connect();
    console.log("Database connected successfully");

    const server = app.listen(PORT, HOST, () => {
      console.log(`Server running on port ${PORT}`);
    });

    // Graceful shutdown
    const shutdown = async (signal: string) => {
      console.log(`${signal} received. Shutting down gracefully...`);

      server.close(async () => {
        await prisma.$disconnect();
        console.log("Database disconnected");
        process.exit(0);
      });
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("Failed to start server:", error);

    await prisma.$disconnect();
    process.exit(1);
  }
};

startServer();