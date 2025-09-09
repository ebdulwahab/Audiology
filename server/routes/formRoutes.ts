import { Router } from "express";
import FormResponse from "../models/FormResponse.js"; // keep .js for ESM

const router = Router();

/**
 * GET /api/forms
 * ?patientId=&formType=&sort=newest|oldest&page=1&limit=20
 */
router.get("/", async (req, res) => {
  try {
    const { patientId, formType } = req.query;
    const sortRaw = typeof req.query.sort === "string" ? req.query.sort : undefined;
    const pageRaw = typeof req.query.page === "string" ? req.query.page : undefined;
    const limitRaw = typeof req.query.limit === "string" ? req.query.limit : undefined;

    const q: Record<string, any> = {};
    if (patientId) q.patientId = patientId;
    if (formType) q.formType = formType;

    // ✅ TS-safe sort spec
    const sortSpec: Record<string, 1 | -1> = {
      createdAt: sortRaw === "oldest" ? 1 : -1,
    };

    const pageNum = Math.max(1, parseInt(pageRaw || "1", 10) || 1);
    const limitNum = Math.min(100, parseInt(limitRaw || "20", 10) || 20);

    const [items, total] = await Promise.all([
      FormResponse.find(q).sort(sortSpec).skip((pageNum - 1) * limitNum).limit(limitNum).lean(),
      FormResponse.countDocuments(q),
    ]);

    res.json({ items, total, page: pageNum, limit: limitNum });
  } catch (err: any) {
    console.error("GET /api/forms error:", err);
    res.status(500).json({ message: err?.message || "Failed to fetch forms." });
  }
});

/** POST /api/forms */
router.post("/", async (req, res) => {
  try {
    const { patientId, formType, answers, score } = req.body;
    if (!patientId || !formType || !answers) {
      return res.status(400).json({ message: "Missing required fields." });
    }
    const doc = await FormResponse.create({ patientId, formType, answers, score });
    res.status(201).json(doc);
  } catch (err: any) {
    console.error("POST /api/forms error:", err);
    res.status(400).json({ message: err?.message || "Failed to save form." });
  }
});

/** GET /api/forms/:id */
router.get("/:id", async (req, res) => {
  try {
    const item = await FormResponse.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Not found" });
    res.json(item);
  } catch (err: any) {
    res.status(500).json({ message: err?.message || "Failed to fetch form." });
  }
});

/** PUT /api/forms/:id */
router.put("/:id", async (req, res) => {
  try {
    const updated = await FormResponse.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true }
    );
    if (!updated) return res.status(404).json({ message: "Not found" });
    res.json(updated);
  } catch (err: any) {
    res.status(400).json({ message: err?.message || "Update failed." });
  }
});

/** DELETE /api/forms/:id */
router.delete("/:id", async (req, res) => {
  try {
    const deleted = await FormResponse.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Not found" });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(400).json({ message: err?.message || "Failed to delete form." });
  }
});

export default router;
