import { Router, type IRouter } from "express";
import { db, profilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpsertProfileBody } from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/profile", requireAuth, async (req, res): Promise<void> => {
  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.userId, req.user!.userId));

  if (!profile) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  res.json({
    id: profile.id,
    userId: profile.userId,
    name: profile.name,
    email: profile.email,
    phone: profile.phone ?? null,
    linkedinUrl: profile.linkedinUrl ?? null,
    githubUrl: profile.githubUrl ?? null,
    portfolioUrl: profile.portfolioUrl ?? null,
    location: profile.location ?? null,
    graduationYear: profile.graduationYear ?? null,
    skills: profile.skills ?? [],
    updatedAt: profile.updatedAt,
  });
});

router.put("/profile", requireAuth, async (req, res): Promise<void> => {
  const parsed = UpsertProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const userId = req.user!.userId;
  const data = parsed.data;

  const [existing] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.userId, userId));

  let profile;
  if (existing) {
    [profile] = await db
      .update(profilesTable)
      .set({
        name: data.name,
        email: data.email,
        phone: data.phone ?? null,
        linkedinUrl: data.linkedinUrl ?? null,
        githubUrl: data.githubUrl ?? null,
        portfolioUrl: data.portfolioUrl ?? null,
        location: data.location ?? null,
        graduationYear: data.graduationYear ?? null,
        skills: data.skills ?? [],
      })
      .where(eq(profilesTable.userId, userId))
      .returning();
  } else {
    [profile] = await db
      .insert(profilesTable)
      .values({
        userId,
        name: data.name,
        email: data.email,
        phone: data.phone ?? null,
        linkedinUrl: data.linkedinUrl ?? null,
        githubUrl: data.githubUrl ?? null,
        portfolioUrl: data.portfolioUrl ?? null,
        location: data.location ?? null,
        graduationYear: data.graduationYear ?? null,
        skills: data.skills ?? [],
      })
      .returning();
  }

  res.json({
    id: profile.id,
    userId: profile.userId,
    name: profile.name,
    email: profile.email,
    phone: profile.phone ?? null,
    linkedinUrl: profile.linkedinUrl ?? null,
    githubUrl: profile.githubUrl ?? null,
    portfolioUrl: profile.portfolioUrl ?? null,
    location: profile.location ?? null,
    graduationYear: profile.graduationYear ?? null,
    skills: profile.skills ?? [],
    updatedAt: profile.updatedAt,
  });
});

export default router;
