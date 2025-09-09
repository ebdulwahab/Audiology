// server/routes/alertRoutes.ts
import { Router, Request, Response } from "express";
import mongoose from "mongoose";
import Alert from "../models/Alert";

const router = Router();

const TYPES = ["routine", "intervention", "assessment", "compliance", "custom"] as const;
const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
const STATUSES = ["active", "completed", "dismissed"] as const;

/** CREATE */
router.post("/", async (req: Request, res: Response) => {
  try {
    const {
      patientId,
      patientName,
      type,
      priority,
      message,
      dueDate,
      createdBy,
      status,
      notes,
    } = req.body || {};

    // Required fields
    if (!patientId || !patientName || !type || !priority || !message || !dueDate) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    // Validate enums (friendlier errors than raw Mongoose)
    if (!TYPES.includes(type)) {
      return res.status(400).json({ message: `Invalid type. Must be one of: ${TYPES.join(", ")}` });
    }
    if (!PRIORITIES.includes(priority)) {
      return res.status(400).json({ message: `Invalid priority. Must be one of: ${PRIORITIES.join(", ")}` });
    }
    if (status && !STATUSES.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Must be one of: ${STATUSES.join(", ")}` });
    }

    // Create
    const doc = await Alert.create({
      patientId,
      patientName,
      type,
      priority,
      message,
      dueDate, // stored as "yyyy-mm-dd"
      createdDate: new Date().toISOString().split("T")[0],
      createdBy: createdBy || "System",
      status: status || "active",
      notes,
    });

    res.status(201).json(doc);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to create alert." });
  }
});

/** LIST (optional filters: patientId, status, priority) */
router.get("/", async (req: Request, res: Response) => {
  try {
    const { patientId, status, priority } = req.query;

    const q: Record<string, any> = {};

    if (patientId) {
      const pid = String(patientId);
      if (!mongoose.isValidObjectId(pid)) {
        // Return empty list if pid is malformed to avoid CastError 500s
        return res.json([]);
      }
      q.patientId = new mongoose.Types.ObjectId(pid);
    }

    if (status) q.status = String(status);
    if (priority) q.priority = String(priority);

    const items = await Alert.find(q).sort({ dueDate: 1 }).lean();
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to fetch alerts." });
  }
});

/** READ ONE */
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid alert id." });
    }
    const item = await Alert.findById(id);
    if (!item) return res.status(404).json({ message: "Not found" });
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to fetch alert." });
  }
});

/** UPDATE (partial or full) */
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid alert id." });
    }

    // If client sends type/priority/status, validate to keep errors friendly
    const { type, priority, status } = req.body || {};
    if (type && !TYPES.includes(type)) {
      return res.status(400).json({ message: `Invalid type. Must be one of: ${TYPES.join(", ")}` });
    }
    if (priority && !PRIORITIES.includes(priority)) {
      return res.status(400).json({ message: `Invalid priority. Must be one of: ${PRIORITIES.join(", ")}` });
    }
    if (status && !STATUSES.includes(status)) {
      return res.status(400).json({ message: `Invalid status. Must be one of: ${STATUSES.join(", ")}` });
    }

    const item = await Alert.findByIdAndUpdate(id, req.body, { new: true });
    if (!item) return res.status(404).json({ message: "Not found" });
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to update alert." });
  }
});

/** DELETE (optional) */
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid alert id." });
    }
    const r = await Alert.findByIdAndDelete(id);
    if (!r) return res.status(404).json({ message: "Not found" });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to delete alert." });
  }
});

export default router;
