// Job Ranking Engine — scores jobs against user profile
import type { AggregatedJobData, JobRankingResult } from "./jobProviders/types";
import type { Profile, ResumeAnalysis } from "@workspace/db";

const TECH_SKILLS = new Set([
  "javascript", "typescript", "python", "java", "c++", "c#", "go", "rust", "ruby", "php",
  "react", "vue", "angular", "node.js", "django", "flask", "spring", "express",
  "postgresql", "mysql", "mongodb", "redis", "aws", "azure", "gcp", "docker", "kubernetes",
  "tensorflow", "pytorch", "pandas", "numpy", "react native", "flutter", "swift", "kotlin",
]);

const SOFT_SKILLS = new Set([
  "communication", "leadership", "teamwork", "problem solving", "agile", "scrum",
  "project management", "analytical", "collaboration", "mentoring",
]);

function normalizeSkill(skill: string): string {
  return skill.toLowerCase().trim();
}

export interface UserProfileData {
  skills: string[];
  technologies: string[];
  experience: string[];
  education: string[];
  preferredLocations: string[];
  preferredRoles: string[];
}

export function extractUserProfileData(
  profile: Profile,
  resumeAnalysis?: ResumeAnalysis | null
): UserProfileData {
  const profileSkills = profile.skills || [];

  let skills: string[] = [];
  let technologies: string[] = [];
  let experience: string[] = [];
  let education: string[] = [];

  if (resumeAnalysis) {
    skills = resumeAnalysis.skills || profileSkills;
    const expData = resumeAnalysis.experience as Array<{ title?: string }> | null;
    experience = expData?.map((e) => e.title || "").filter(Boolean) || [];
    const eduData = resumeAnalysis.education as Array<{ degree?: string }> | null;
    education = eduData?.map((e) => e.degree || "").filter(Boolean) || [];
  } else {
    skills = profileSkills;
  }

  technologies = skills.filter((s) => TECH_SKILLS.has(normalizeSkill(s)));

  return {
    skills,
    technologies,
    experience,
    education,
    preferredLocations: profile.location ? [profile.location] : [],
    preferredRoles: [],
  };
}

export function computeJobRanking(
  job: AggregatedJobData,
  userProfile: UserProfileData
): JobRankingResult {
  const userSkillSet = new Set(userProfile.skills.map(normalizeSkill));
  const userTechSet = new Set(userProfile.technologies.map(normalizeSkill));
  const jobSkills = [...(job.skills || []), ...(job.technologies || [])];
  const jobSkillSet = new Set(jobSkills.map(normalizeSkill));

  // 1. Skill Match (40%)
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const skill of jobSkillSet) {
    if (userSkillSet.has(skill) || userTechSet.has(skill)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  let skillScore = 0;
  if (jobSkillSet.size > 0) {
    skillScore = Math.round((matchedSkills.length / jobSkillSet.size) * 40);
  } else {
    skillScore = 20;
  }

  // 2. Technology Match (25%)
  const jobTechSet = new Set((job.technologies || []).map(normalizeSkill));
  const matchedTech: string[] = [];
  const missingTech: string[] = [];

  for (const tech of jobTechSet) {
    if (userTechSet.has(tech)) {
      matchedTech.push(tech);
    } else {
      missingTech.push(tech);
    }
  }

  let techScore = 0;
  if (jobTechSet.size > 0) {
    techScore = Math.round((matchedTech.length / jobTechSet.size) * 25);
  } else {
    techScore = 12;
  }

  // 3. Experience Match (15%)
  let experienceScore = 8;
  const jobTitleLower = job.title.toLowerCase();
  const experienceLevels = [
    { level: 5, terms: ["director", "vp", "head of", "chief"] },
    { level: 4, terms: ["principal", "architect", "staff"] },
    { level: 3, terms: ["senior", "lead", "sr."] },
    { level: 2, terms: ["mid", "intermediate"] },
    { level: 1, terms: ["junior", "jr.", "entry", "intern"] },
  ];

  let jobLevel = 2;
  for (const { level, terms } of experienceLevels) {
    if (terms.some((t) => jobTitleLower.includes(t))) {
      jobLevel = level;
      break;
    }
  }

  // Check user experience titles for level match
  const userExpTitles = userProfile.experience.join(" ").toLowerCase();
  let userLevel = 2;
  for (const { level, terms } of experienceLevels) {
    if (terms.some((t) => userExpTitles.includes(t))) {
      userLevel = level;
      break;
    }
  }

  if (userLevel >= jobLevel) {
    experienceScore = 15;
  } else if (userLevel === jobLevel - 1) {
    experienceScore = 10;
  } else if (userLevel === jobLevel - 2) {
    experienceScore = 5;
  }

  // 4. Location Match (10%)
  let locationScore = 5;
  if (userProfile.preferredLocations.length > 0 && job.location) {
    const jobLoc = job.location.toLowerCase();
    const hasMatch = userProfile.preferredLocations.some((loc) =>
      jobLoc.includes(loc.toLowerCase()) || loc.toLowerCase().includes(jobLoc)
    );
    if (hasMatch) {
      locationScore = 10;
    } else if (job.remote) {
      locationScore = 8;
    }
  } else if (job.remote) {
    locationScore = 8;
  }

  // 5. Keyword Relevance (10%)
  const jobText = `${job.title} ${job.description || ""}`.toLowerCase();
  const keywordMatches = userProfile.skills.filter((s) =>
    jobText.includes(normalizeSkill(s))
  );
  const keywordScore = Math.min(10, keywordMatches.length * 2);

  // Total Score
  const totalScore = Math.min(100, skillScore + techScore + experienceScore + locationScore + keywordScore);

  // Determine recommendation category
  let recommendationCategory: "apply_immediately" | "good_fit" | "low_priority";
  if (totalScore >= 70) {
    recommendationCategory = "apply_immediately";
  } else if (totalScore >= 45) {
    recommendationCategory = "good_fit";
  } else {
    recommendationCategory = "low_priority";
  }

  // Generate explanation
  const strengths: string[] = [];
  if (matchedSkills.length >= 3) {
    strengths.push(`Strong skill alignment: ${matchedSkills.slice(0, 3).join(", ")}`);
  } else if (matchedSkills.length > 0) {
    strengths.push(`Matching skills: ${matchedSkills.join(", ")}`);
  }
  if (job.remote) {
    strengths.push("Remote work opportunity");
  }
  if (experienceScore >= 12) {
    strengths.push("Experience level matches well");
  }
  if (locationScore >= 8) {
    strengths.push("Location preference aligned");
  }

  const missing = [...missingSkills.slice(0, 5)];
  const explanation = generateExplanation(totalScore, recommendationCategory, strengths, missing);

  return {
    matchScore: totalScore,
    recommendationCategory,
    strengths,
    missingSkills,
    explanation,
  };
}

function generateExplanation(
  score: number,
  category: string,
  strengths: string[],
  missingSkills: string[]
): string {
  if (category === "apply_immediately") {
    return `Excellent match (${score}%). ${strengths.join(". ")}.`;
  } else if (category === "good_fit") {
    const missing = missingSkills.length > 0 ? `Consider improving: ${missingSkills.slice(0, 3).join(", ")}.` : "";
    return `Good potential (${score}%). ${strengths.join(". ")}. ${missing}`;
  } else {
    const missing = missingSkills.length > 0 ? `Key gaps: ${missingSkills.slice(0, 3).join(", ")}.` : "";
    return `Lower match (${score}%). ${missing}`;
  }
}

export interface RankedJob {
  job: AggregatedJobData;
  ranking: JobRankingResult;
}

export function rankJobs(
  jobs: AggregatedJobData[],
  userProfile: UserProfileData
): RankedJob[] {
  const ranked = jobs.map((job) => ({
    job,
    ranking: computeJobRanking(job, userProfile),
  }));

  // Sort by match score descending
  ranked.sort((a, b) => b.ranking.matchScore - a.ranking.matchScore);

  return ranked;
}

export function categorizeJobs(ranked: RankedJob[]): {
  applyImmediately: RankedJob[];
  goodFit: RankedJob[];
  lowPriority: RankedJob[];
} {
  return {
    applyImmediately: ranked.filter((r) => r.ranking.recommendationCategory === "apply_immediately"),
    goodFit: ranked.filter((r) => r.ranking.recommendationCategory === "good_fit"),
    lowPriority: ranked.filter((r) => r.ranking.recommendationCategory === "low_priority"),
  };
}
