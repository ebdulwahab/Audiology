import { Router } from "express";
// In TS source, prefer extensionless import:
import Doctor from "../models/Doctor"; // <- change from "../models/Doctor.js"

const router = Router();

/** Create a doctor */
router.post("/", async (req, res, next) => {
  try {
    const doc = await Doctor.create(req.body);
    res.status(201).json(doc);
  } catch (e) { next(e); }
});

/** List doctors (basic pagination) */
router.get("/", async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(String(req.query.limit ?? "50"), 10), 100);
    const docs = await Doctor.find().sort({ createdAt: -1 }).limit(limit);
    res.json(docs);
  } catch (e) { next(e); }
});

/**
 * “Current doctor” (MUST be before "/:id")
 * If x-doctor-id header present, use it; else newest active one.
 */
router.get("/me/current", async (req, res, next) => {
  try {
    const id = (req.headers["x-doctor-id"] as string) || "";
    let doc = null;
    if (id) doc = await Doctor.findById(id);
    if (!doc) doc = await Doctor.findOne({ active: true }).sort({ createdAt: -1 });
    if (!doc) return res.status(404).json({ message: "No active doctor found" });
    res.json(doc);
  } catch (e) { next(e); }
});

/** Get by id (keep AFTER /me/current) */
router.get("/:id", async (req, res, next) => {
  try {
    const doc = await Doctor.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: "Doctor not found" });
    res.json(doc);
  } catch (e) { next(e); }
});

export default router;
