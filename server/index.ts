// server/index.ts
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";

import connectDB from "./config/db.js";
import { handleDemo } from "./routes/demo.js";
import formRoutes from "./routes/formRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import alertRoutes from "./routes/alertRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";

// ---------- ESM __dirname ----------
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---------- .env ----------
const envPath = path.resolve(__dirname, "./.env");
console.log("📂 Looking for .env at:", envPath);
dotenv.config({ path: envPath });
dotenv.config({ path: path.join(__dirname, ".env") });

console.log("🧪 MONGO_URI:", process.env.MONGO_URI);

// ---------- DB ----------
connectDB();

// ---------- Resolve client build folder ----------
/**
 * In a typical repo:
 *   client/            (vite project)
 *   server/
 *   server/index.ts
 * The Vite production build lives at client/dist.
 */
const CANDIDATE_CLIENT_DIRS = [
  path.resolve(__dirname, "../client/dist"),
  path.resolve(__dirname, "../../client/dist"),
  path.resolve(__dirname, "../dist"), // if you copied build beside server
];
const CLIENT_DIR = CANDIDATE_CLIENT_DIRS.find((p) => fs.existsSync(p)) ?? "";
if (CLIENT_DIR) {
  console.log("🧩 Serving client from:", CLIENT_DIR);
} else {
  console.warn("⚠️  No client build folder found (client/dist). SPA routes will 404 in prod.");
}

// ---------- App ----------
export function createServer() {
  const app = express();

  // CORS
  app.use(
    cors({
      origin: [
        "http://localhost:8080", // your chosen dev port
        "https://localhost:8080",
        "http://127.0.0.1:8080",
        "https://127.0.0.1:8080",
        "http://localhost:5173", // Vite default (just in case)
        "http://127.0.0.1:5173",
      ],
      credentials: true,
    })
  );

  app.use(express.json());

  // Health
  app.get("/api/ping", (_req, res) => {
    res.json({ message: "Hello from Express server with MongoDB!" });
  });

  // Demo
  app.get("/api/demo", handleDemo);

  // ---------- APIs ----------
  app.use("/api/forms", formRoutes);
  app.use("/api/patients", patientRoutes);
  app.use("/api/appointments", appointmentRoutes);
  app.use("/api/alerts", alertRoutes);
  app.use("/api/doctors", doctorRoutes);

  // ---------- Static client + SPA fallback ----------
  if (CLIENT_DIR) {
    // Serve static assets
    app.use(express.static(CLIENT_DIR));

    // History fallback for non-API routes
    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      // send index.html so React Router can handle the route
      res.sendFile(path.join(CLIENT_DIR, "index.html"));
    });
  }

  // ---------- Error handler ----------
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ message: err?.message || "Server error" });
  });

  return app;
}
