// server/start.ts

// Load environment variables FIRST (before any other imports that may read them)
import "dotenv/config";

import { createServer } from "./index.js"; // keep .js for ESM runtime

async function startServer() {
  try {
    const app = await createServer();

    const PORT = Number(process.env.PORT) || 3000;

    // Optional: quiet, sanitized check so you don't leak the full URI in logs
    if (process.env.MONGO_URI) {
      console.log("MONGO_URI: [set]");
    } else {
      console.log("MONGO_URI: undefined");
    }

    app.listen(PORT, () => {
      console.log(`🚀 Server listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
