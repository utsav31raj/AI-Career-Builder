import { Router, type IRouter } from "express";
import path from "path";
import fs from "fs";
import { createRequire } from "node:module";
import { eq } from "drizzle-orm";
import { db, resumesTable, resumeAnalysesTable } from "@workspace/db";
import { requireAuth } from "../lib/auth";
import { parseResumeText } from "../lib/resumeParser";

const _require = createRequire(import.meta.url);
const pdf = _require("pdf-parse") as (buffer: Buffer) => Promise<{ text: string; numpages: number }>;

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const uploadsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads");

const router: IRouter = Router();

router.post("/resume/analyze", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const [resume] = await db
    .select()
    .from(resumesTable)
    .where(eq(resumesTable.userId, userId));

  if (!resume) {
    res.status(404).json({ error: "No resume uploaded. Please upload a PDF first." });
    return;
  }

  const filePath = path.join(uploadsDir, resume.filename);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: "Resume file not found on server." });
    return;
  }

  try {
    const buffer = fs.readFileSync(filePath);
    const data = await pdf(buffer);
    const parsed = parseResumeText(data.text);

    const values = {
      userId,
      extractedText: data.text,
      name: parsed.name,
      email: parsed.email,
      phone: parsed.phone,
      skills: parsed.skills,
      education: parsed.education as object[],
      experience: parsed.experience as object[],
      projects: parsed.projects as object[],
      certifications: parsed.certifications,
      completenessScore: parsed.completenessScore,
      suggestions: parsed.suggestions,
      analyzedAt: new Date(),
    };

    const [analysis] = await db
      .insert(resumeAnalysesTable)
      .values(values)
      .onConflictDoUpdate({
        target: resumeAnalysesTable.userId,
        set: { ...values },
      })
      .returning();

    res.json({
      id: analysis.id,
      userId: analysis.userId,
      name: analysis.name,
      email: analysis.email,
      phone: analysis.phone,
      skills: analysis.skills,
      education: analysis.education,
      experience: analysis.experience,
      projects: analysis.projects,
      certifications: analysis.certifications,
      completenessScore: analysis.completenessScore,
      suggestions: analysis.suggestions,
      analyzedAt: analysis.analyzedAt,
    });
  } catch (err) {
    req.log?.error(err, "Resume parsing failed");
    res.status(500).json({ error: "Failed to parse resume PDF." });
  }
});

router.get("/resume/analysis", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const [analysis] = await db
    .select()
    .from(resumeAnalysesTable)
    .where(eq(resumeAnalysesTable.userId, userId));

  if (!analysis) {
    res.status(404).json({ error: "No analysis found. Analyze your resume first." });
    return;
  }

  res.json({
    id: analysis.id,
    userId: analysis.userId,
    name: analysis.name,
    email: analysis.email,
    phone: analysis.phone,
    skills: analysis.skills,
    education: analysis.education,
    experience: analysis.experience,
    projects: analysis.projects,
    certifications: analysis.certifications,
    completenessScore: analysis.completenessScore,
    suggestions: analysis.suggestions,
    analyzedAt: analysis.analyzedAt,
  });
});

export default router;
