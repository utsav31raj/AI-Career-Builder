import { Router, type IRouter } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { db, resumesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const uploadsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, _file, cb) => {
    const userId = (req as any).user?.userId ?? "unknown";
    const timestamp = Date.now();
    cb(null, `resume_${userId}_${timestamp}.pdf`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"));
    }
  },
});

const router: IRouter = Router();

router.get("/resume", requireAuth, async (req, res): Promise<void> => {
  const [resume] = await db
    .select()
    .from(resumesTable)
    .where(eq(resumesTable.userId, req.user!.userId));

  if (!resume) {
    res.status(404).json({ error: "No resume found" });
    return;
  }

  res.json({
    id: resume.id,
    userId: resume.userId,
    filename: resume.filename,
    originalName: resume.originalName,
    uploadedAt: resume.uploadedAt,
  });
});

router.post("/resume/upload", requireAuth, (req, res, next) => {
  upload.single("file")(req, res, async (err) => {
    if (err) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: "No file uploaded" });
      return;
    }

    try {
      const userId = req.user!.userId;
      const filename = req.file.filename;
      const originalName = req.file.originalname;

      const [existing] = await db
        .select()
        .from(resumesTable)
        .where(eq(resumesTable.userId, userId));

      let resume;
      if (existing) {
        const oldFile = path.join(uploadsDir, existing.filename);
        if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);

        [resume] = await db
          .update(resumesTable)
          .set({ filename, originalName, uploadedAt: new Date() })
          .where(eq(resumesTable.userId, userId))
          .returning();
      } else {
        [resume] = await db
          .insert(resumesTable)
          .values({ userId, filename, originalName })
          .returning();
      }

      res.json({
        id: resume.id,
        userId: resume.userId,
        filename: resume.filename,
        originalName: resume.originalName,
        uploadedAt: resume.uploadedAt,
      });
    } catch (e) {
      next(e);
    }
  });
});

router.get("/resume/download", requireAuth, async (req, res): Promise<void> => {
  const [resume] = await db
    .select()
    .from(resumesTable)
    .where(eq(resumesTable.userId, req.user!.userId));

  if (!resume) {
    res.status(404).json({ error: "No resume found" });
    return;
  }

  const filePath = path.join(uploadsDir, resume.filename);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: "Resume file not found on server" });
    return;
  }

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${resume.originalName}"`);
  fs.createReadStream(filePath).pipe(res);
});

export default router;
