// server/routes/patientRoutes.ts
import express from "express";
import mongoose from "mongoose";
import Patient from "../models/Patient.js"; // keep .js for ESM at runtime

const router = express.Router();

/* ---------- helpers ---------- */
const isObjectId = (v: string) => mongoose.Types.ObjectId.isValid(v);
const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));
const pick = <T extends object>(obj: any, keys: (keyof T)[]) =>
  keys.reduce((acc: any, k) => {
    if (obj[k] !== undefined) acc[k] = obj[k];
    return acc;
  }, {});

// fields you allow from clients (include profile extras)
const ALLOWED_FIELDS = [
  "name",
  "initials",
  "age",
  "dateOfBirth",
  "gender",
  "phone",
  "email",
  "address",
  "status",
  "lastVisit",
  "nextAppointment",
  "condition",
  "assessmentsCompleted",
  "totalAssessments",

  // fields used on PatientProfile
  "hearingAidStatus",
  "hearingAidModel",
  "hearingLoss",
  "parentContact",
  "insurance",
  "alerts",
] as const;

/* ---------- list (search + pagination + filters) ---------- */
router.get("/", async (req, res) => {
  try {
    const { q = "", status, ids } = req.query as Record<string, string | undefined>;
    const page = clamp(parseInt(String(req.query.page || "1"), 10) || 1, 1, 10_000);
    const limit = clamp(parseInt(String(req.query.limit || "50"), 10) || 50, 1, 100);

    const query: any = {};
    if (q) {
      const rx = new RegExp(
        String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );
      query.$or = [{ name: rx }, { initials: rx }];
    }
    if (status) query.status = status;
    if (ids) {
      const list = String(ids)
        .split(",")
        .map((s) => s.trim())
        .filter(isObjectId);
      if (list.length > 0) query._id = { $in: list };
    }

    const [items, total] = await Promise.all([
      Patient.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Patient.countDocuments(query),
    ]);

    res.json({
      items,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit) || 1,
    });
  } catch (e: any) {
    res.status(500).json({ message: e?.message || "Failed to fetch patients" });
  }
});

/* ---------- read one (robust) ---------- */
router.get("/:id", async (req, res) => {
  try {
    const raw = req.params.id;
    const id = decodeURIComponent(raw || "");

    // 1) try by ObjectId
    if (isObjectId(id)) {
      const byId = await Patient.findById(id).lean();
      if (byId) return res.json(byId);
      // fall through to alternative lookups
    }

    // 2) try exact name / initials match (for non-ObjectId links)
    const byFields = await Patient.findOne({
      $or: [
        { name: id },
        { initials: id.toUpperCase() },
      ],
    }).lean();
    if (byFields) return res.json(byFields);

    // 3) try case-insensitive regex on name/initials (last resort)
    const rx = new RegExp(id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    const byRegex = await Patient.findOne({ $or: [{ name: rx }, { initials: rx }] }).lean();
    if (byRegex) return res.json(byRegex);

    return res.status(404).json({ message: "Patient not found" });
  } catch (e: any) {
    res.status(500).json({ message: e?.message || "Failed to fetch patient" });
  }
});

/* ---------- create ---------- */
router.post("/", async (req, res) => {
  try {
    const data = pick<typeof req.body>(req.body, ALLOWED_FIELDS as any);

    // derive initials if missing
    if (!data.initials && data.name) {
      const initials = String(data.name)
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .filter(Boolean)
        .join("")
        .toUpperCase();
      (data as any).initials = initials || "PT";
    }

    const created = await Patient.create(data);
    res.status(201).json(created);
  } catch (e: any) {
    res.status(400).json({ message: e?.message || "Failed to create patient" });
  }
});

/* ---------- update ---------- */
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      return res.status(400).json({ message: "Invalid patient id" });
    }
    const data = pick<typeof req.body>(req.body, ALLOWED_FIELDS as any);

    // if name changed but no initials provided, refresh initials
    if (data.name && data.initials === undefined) {
      const initials = String(data.name)
        .trim()
        .split(/\s+/)
        .map((n) => n[0])
        .filter(Boolean)
        .join("")
        .toUpperCase();
      (data as any).initials = initials || "PT";
    }

    const updated = await Patient.findByIdAndUpdate(id, data, { new: true });
    if (!updated) return res.status(404).json({ message: "Patient not found" });
    res.json(updated);
  } catch (e: any) {
    res.status(400).json({ message: e?.message || "Failed to update patient" });
  }
});

/* ---------- delete ---------- */
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      return res.status(400).json({ message: "Invalid patient id" });
    }
    const deleted = await Patient.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Patient not found" });
    res.json({ ok: true });
  } catch (e: any) {
    res.status(400).json({ message: e?.message || "Failed to delete patient" });
  }
});

export default router;
