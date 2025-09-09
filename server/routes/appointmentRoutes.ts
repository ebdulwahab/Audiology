// server/routes/appointmentRoutes.ts
import { Router, Request, Response } from "express";
import Appointment from "../models/Appointment.js"; // ESM-safe .js suffix

const router = Router();

// Small helper to normalize client values to model enum
function normalizeStatus(s?: string) {
  if (!s) return undefined;
  return s === "pending" ? "scheduled" : s;
}

// CREATE
router.post("/", async (req: Request, res: Response) => {
  try {
    const {
      patientId,
      patientName,
      patientAge,
      date,
      time,
      type,
      clinician,
      duration,
      status,
      notes,
      priority,
      reminderSent,
    } = req.body;

    if (!patientId || !patientName || !date || !time || !type) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    const doc = await Appointment.create({
      patientId,
      patientName,
      patientAge,
      date,
      time,
      type,
      clinician,
      duration,
      status: normalizeStatus(status), // normalize "pending" -> "scheduled"
      notes,
      priority,
      reminderSent,
    });

    res.status(201).json(doc);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to create appointment." });
  }
});

// LIST (optional filters: patientId, date)
router.get("/", async (req: Request, res: Response) => {
  try {
    const { patientId, date } = req.query;
    const query: any = {};
    if (patientId) query.patientId = patientId;
    if (date) query.date = date;

    const items = await Appointment.find(query).sort({ date: 1, time: 1 }).lean();
    res.json(items);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to fetch appointments." });
  }
});

// READ ONE
router.get("/:id", async (req: Request, res: Response) => {
  try {
    const item = await Appointment.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Not found" });
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to fetch appointment." });
  }
});

// UPDATE
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const payload = { ...req.body };
    if (payload.status) payload.status = normalizeStatus(payload.status);

    const item = await Appointment.findByIdAndUpdate(req.params.id, payload, {
      new: true,
    });
    if (!item) return res.status(404).json({ message: "Not found" });
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to update appointment." });
  }
});

// DELETE (optional)
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const r = await Appointment.findByIdAndDelete(req.params.id);
    if (!r) return res.status(404).json({ message: "Not found" });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to delete appointment." });
  }
});

export default router;
