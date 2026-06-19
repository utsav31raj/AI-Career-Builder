import { Router, type IRouter } from "express";
import { db, profilesTable, resumesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const userId = req.user!.userId;

  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.userId, userId));

  const [resume] = await db
    .select()
    .from(resumesTable)
    .where(eq(resumesTable.userId, userId));

  const profileComplete = !!(
    profile &&
    profile.phone &&
    profile.linkedinUrl &&
    profile.location &&
    profile.skills?.length > 0
  );

  res.json({
    profileComplete,
    hasResume: !!resume,
    skillCount: profile?.skills?.length ?? 0,
    name: profile?.name ?? req.user!.email.split("@")[0],
    email: profile?.email ?? req.user!.email,
    resumeFilename: resume?.originalName ?? null,
    location: profile?.location ?? null,
    graduationYear: profile?.graduationYear ?? null,
    linkedinUrl: profile?.linkedinUrl ?? null,
    githubUrl: profile?.githubUrl ?? null,
    portfolioUrl: profile?.portfolioUrl ?? null,
    phone: profile?.phone ?? null,
    skills: profile?.skills ?? [],
  });
});

export default router;
