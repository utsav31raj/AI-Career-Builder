import type { ResumeAnalysis } from "@workspace/db";

export interface JobDescription {
  jobTitle: string;
  description: string | null;
  companyName: string;
  location?: string | null;
  employmentType?: string | null;
}

export interface AnalysisResult {
  readinessScore: number;
  recommendationType: "strongly_recommended" | "recommended_after_improvements" | "not_recommended";
  strengths: string[];
  missingSkills: string[];
  improvementAreas: string[];
  recommendations: string[];
  missingKeywords: string[];
  atsTips: string[];
}

export interface CoverLetterData {
  content: string;
}

export interface InterviewPrepData {
  technicalQuestions: string[];
  behavioralQuestions: string[];
  hrQuestions: string[];
  topicsToRevise: string[];
  keyConcepts: string[];
}

// Common technical skills/keywords to look for
const TECHNICAL_SKILLS = [
  "javascript", "typescript", "python", "java", "c++", "c#", "go", "rust", "ruby", "php",
  "react", "angular", "vue", "node", "express", "next", "nestjs", "django", "flask", "spring",
  "aws", "azure", "gcp", "docker", "kubernetes", "terraform", "ci/cd", "jenkins",
  "postgresql", "mysql", "mongodb", "redis", "elasticsearch", "graphql", "rest", "api",
  "machine learning", "ai", "data science", "tensorflow", "pytorch", "pandas", "numpy",
  "git", "agile", "scrum", "testing", "unit testing", "integration testing", "tdd",
  "microservices", "serverless", "lambda", "sqs", "sns", "kafka", "rabbitmq",
  "html", "css", "tailwind", "sass", "webpack", "vite", "npm", "yarn", "pnpm",
  "linux", "unix", "bash", "shell", "devops", "sre", "monitoring", "logging",
];

const SOFT_SKILLS = [
  "leadership", "communication", "teamwork", "problem-solving", "analytical",
  "presentation", "project management", "time management", "collaboration",
  "adaptability", "creativity", "critical thinking", "attention to detail",
  "mentoring", "stakeholder management", "negotiation", "conflict resolution",
];

const HR_KEYWORDS = [
  "experience", "years", "bachelor", "master", "phd", "degree", "certification",
  "remote", "hybrid", "onsite", "full-time", "part-time", "contract", "freelance",
];

function normalizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

function extractKeywords(text: string): Set<string> {
  const words = normalizeText(text);
  return new Set(words);
}

function findMatches(sourceKeywords: Set<string>, targetKeywords: Set<string>): string[] {
  const matches: string[] = [];
  for (const keyword of sourceKeywords) {
    if (targetKeywords.has(keyword)) {
      matches.push(keyword);
    }
  }
  return matches;
}

function findTechnicalMatches(text: string): string[] {
  const lowerText = text.toLowerCase();
  return TECHNICAL_SKILLS.filter((skill) => lowerText.includes(skill));
}

function findSoftSkillMatches(text: string): string[] {
  const lowerText = text.toLowerCase();
  return SOFT_SKILLS.filter((skill) => lowerText.includes(skill));
}

export function analyzeApplicationReadiness(
  resumeAnalysis: ResumeAnalysis,
  job: JobDescription
): AnalysisResult {
  // Extract all text from resume analysis
  const resumeSkills = (resumeAnalysis.skills as string[]) ?? [];
  const resumeText = [
    resumeAnalysis.extractedText ?? "",
    resumeSkills.join(" "),
    (resumeAnalysis.experience as Array<{ title?: string; company?: string; bullets?: string[] }>)
      ?.map((e) => `${e.title ?? ""} ${e.company ?? ""} ${(e.bullets ?? []).join(" ")}`)
      .join(" ") ?? "",
    (resumeAnalysis.projects as Array<{ name?: string; description?: string; technologies?: string[] }>)
      ?.map((p) => `${p.name ?? ""} ${p.description ?? ""} ${(p.technologies ?? []).join(" ")}`)
      .join(" ") ?? "",
  ].join(" ");

  const jobText = [job.jobTitle, job.description ?? "", job.companyName].join(" ");

  // Find technical skill matches
  const resumeTechSkills = findTechnicalMatches(resumeText);
  const jobTechSkills = findTechnicalMatches(jobText);

  // Find soft skill matches
  const resumeSoftSkills = findSoftSkillMatches(resumeText);
  const jobSoftSkills = findSoftSkillMatches(jobText);

  // Find missing skills
  const missingTechSkills = jobTechSkills.filter((skill) => !resumeTechSkills.includes(skill));
  const missingSoftSkills = jobSoftSkills.filter((skill) => !resumeSoftSkills.includes(skill));

  // Calculate keyword matches
  const resumeKeywords = extractKeywords(resumeText);
  const jobKeywords = extractKeywords(jobText);
  const keywordMatches = findMatches(resumeKeywords, jobKeywords);

  // Calculate readiness score
  let score = 0;

  // Technical skills match (max 35 points)
  const techMatchRatio = jobTechSkills.length > 0
    ? resumeTechSkills.filter((s) => jobTechSkills.includes(s)).length / jobTechSkills.length
    : 0.5;
  score += techMatchRatio * 35;

  // Soft skills match (max 15 points)
  const softMatchRatio = jobSoftSkills.length > 0
    ? resumeSoftSkills.filter((s) => jobSoftSkills.includes(s)).length / jobSoftSkills.length
    : 0.5;
  score += softMatchRatio * 15;

  // Keyword overlap (max 20 points)
  const keywordRatio = jobKeywords.size > 0 ? keywordMatches.length / Math.min(jobKeywords.size, 50) : 0;
  score += keywordRatio * 20;

  // Experience relevance (max 20 points)
  const experience = resumeAnalysis.experience as Array<{ title?: string; bullets?: string[] }> ?? [];
  const relevantExperience = experience.filter((exp) => {
    const expText = `${exp.title ?? ""} ${(exp.bullets ?? []).join(" ")}`.toLowerCase();
    return jobText.toLowerCase().split(" ").some((word) => expText.includes(word) && word.length > 4);
  });
  const expScore = experience.length > 0 ? Math.min(relevantExperience.length / experience.length, 1) * 20 : 10;
  score += expScore;

  // Education match (max 10 points)
  const education = resumeAnalysis.education as Array<{ degree?: string; field?: string }> ?? [];
  const hasRelevantEducation = education.some((edu) =>
    jobText.toLowerCase().includes((edu.degree ?? "").toLowerCase()) ||
    jobText.toLowerCase().includes((edu.field ?? "").toLowerCase())
  );
  score += hasRelevantEducation ? 10 : 5;

  const readinessScore = Math.round(Math.min(100, Math.max(0, score)));

  // Determine recommendation
  let recommendationType: "strongly_recommended" | "recommended_after_improvements" | "not_recommended";
  if (readinessScore >= 70) {
    recommendationType = "strongly_recommended";
  } else if (readinessScore >= 40) {
    recommendationType = "recommended_after_improvements";
  } else {
    recommendationType = "not_recommended";
  }

  // Generate strengths
  const strengths: string[] = [];
  if (resumeTechSkills.length > 0) {
    const matchedTech = resumeTechSkills.filter((s) => jobTechSkills.includes(s));
    if (matchedTech.length > 0) {
      strengths.push(`Has relevant technical skills: ${matchedTech.slice(0, 5).join(", ")}`);
    }
  }
  if (resumeSoftSkills.length > 0) {
    const matchedSoft = resumeSoftSkills.filter((s) => jobSoftSkills.includes(s));
    if (matchedSoft.length > 0) {
      strengths.push(`Demonstrates key soft skills: ${matchedSoft.slice(0, 3).join(", ")}`);
    }
  }
  if (experience.length > 0) {
    strengths.push(`Has ${experience.length} relevant experience entries`);
  }
  if (education.length > 0) {
    strengths.push(`Educational background aligns with role`);
  }
  if (keywordMatches.length > 10) {
    strengths.push(`Strong keyword alignment with job description`);
  }

  // Generate improvement areas
  const improvementAreas: string[] = [];
  if (missingTechSkills.length > 0) {
    improvementAreas.push(`Develop technical skills: ${missingTechSkills.slice(0, 3).join(", ")}`);
  }
  if (missingSoftSkills.length > 0) {
    improvementAreas.push(`Highlight soft skills: ${missingSoftSkills.slice(0, 3).join(", ")}`);
  }
  if (!resumeAnalysis.extractedText || resumeAnalysis.extractedText.length < 500) {
    improvementAreas.push(`Add more detail to your resume`);
  }

  // Generate recommendations
  const recommendations: string[] = [];
  if (missingTechSkills.length > 0) {
    recommendations.push(`Consider taking courses or building projects in: ${missingTechSkills.slice(0, 3).join(", ")}`);
  }
  if (readinessScore >= 70) {
    recommendations.push(`Your profile is well-suited for this role. Focus on highlighting relevant experience.`);
  } else if (readinessScore >= 40) {
    recommendations.push(`With some improvements, you can be a strong candidate. Focus on the gaps identified.`);
  } else {
    recommendations.push(`This role may require significant upskilling. Consider similar entry-level positions first.`);
  }
  recommendations.push(`Tailor your resume to include more keywords from the job description.`);
  recommendations.push(`Prepare specific examples demonstrating your relevant skills for interviews.`);

  // Generate missing keywords
  const missingKeywords: string[] = [];
  for (const keyword of jobKeywords) {
    if (keyword.length > 4 && !resumeKeywords.has(keyword) && !missingKeywords.includes(keyword)) {
      missingKeywords.push(keyword);
      if (missingKeywords.length >= 10) break;
    }
  }

  // Generate ATS tips
  const atsTips: string[] = [
    "Use standard section headings (Experience, Education, Skills)",
    "Avoid tables, columns, or complex formatting",
    "Include keywords from the job description naturally",
    "Use standard fonts (Arial, Calibri, Times New Roman)",
    "Save as PDF or .docx format",
    "Use bullet points for responsibilities",
    "Quantify achievements with numbers where possible",
    "Spell out acronyms at least once",
  ];

  if (missingKeywords.length > 0) {
    atsTips.push(`Add these keywords from the JD: ${missingKeywords.slice(0, 5).join(", ")}`);
  }

  return {
    readinessScore,
    recommendationType,
    strengths: strengths.length > 0 ? strengths : ["Resume analyzed successfully"],
    missingSkills: [...missingTechSkills.slice(0, 5), ...missingSoftSkills.slice(0, 2)],
    improvementAreas: improvementAreas.length > 0 ? improvementAreas : ["Continue building your skills"],
    recommendations,
    missingKeywords: missingKeywords.slice(0, 10),
    atsTips,
  };
}

export function generateCoverLetter(
  resumeAnalysis: ResumeAnalysis,
  job: JobDescription,
  userName: string
): CoverLetterData {
  const skills = (resumeAnalysis.skills as string[]) ?? [];
  const experience = (resumeAnalysis.experience as Array<{ title?: string; company?: string; bullets?: string[] }>) ?? [];
  const education = (resumeAnalysis.education as Array<{ degree?: string; institution?: string; field?: string }>) ?? [];

  const recentExperience = experience[0];
  const recentEducation = education[0];

  // Extract top skills relevant to the job
  const jobTechSkills = findTechnicalMatches([job.jobTitle, job.description ?? ""].join(" "));
  const relevantSkills = skills.filter((s) =>
    jobTechSkills.some((j) => s.toLowerCase().includes(j.toLowerCase()) || j.toLowerCase().includes(s.toLowerCase()))
  ).slice(0, 5);

  const topSkills = relevantSkills.length > 0 ? relevantSkills : skills.slice(0, 5);

  const currentDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const content = `${currentDate}

${userName}
${resumeAnalysis.email ?? ""}
${resumeAnalysis.phone ?? ""}

Hiring Manager
${job.companyName}
${job.location ?? ""}

Dear Hiring Manager,

I am writing to express my strong interest in the ${job.jobTitle} position at ${job.companyName}. With my background in ${topSkills.slice(0, 3).join(", ")}${topSkills.length > 3 ? `, and ${topSkills.slice(3).join(", ")}` : ""}, I am excited about the opportunity to contribute to your team.

${recentExperience ? `In my current role as ${recentExperience.title ?? "a professional"}${recentExperience.company ? ` at ${recentExperience.company}` : ""}, I have gained valuable experience in ${topSkills.slice(0, 2).join(" and ")}. ${(recentExperience.bullets ?? [])[0] ?? "I have consistently delivered results and contributed to team success."}` : "Throughout my career, I have developed strong technical and collaborative skills that align well with this role."}

I am particularly drawn to ${job.companyName} because of its reputation for ${job.employmentType ? `offering ${job.employmentType} opportunities` : "innovation and excellence"}. I believe my experience with ${topSkills[0] ?? "relevant technologies"} makes me a strong candidate for this role.

${recentEducation ? `I hold a ${recentEducation.degree ?? "degree"}${recentEducation.field ? ` in ${recentEducation.field}` : ""} from ${recentEducation.institution ?? "an accredited institution"}.` : ""} I am committed to continuous learning and staying current with industry best practices.

I would welcome the opportunity to discuss how my background and skills would be a great fit for the ${job.jobTitle} position. Thank you for considering my application.

Sincerely,
${userName}`;

  return { content };
}

export function generateInterviewPrep(
  resumeAnalysis: ResumeAnalysis,
  job: JobDescription
): InterviewPrepData {
  const jobText = [job.jobTitle, job.description ?? ""].join(" ").toLowerCase();
  const techSkills = findTechnicalMatches(jobText);
  const softSkills = findSoftSkillMatches(jobText);

  // Generate technical questions based on job requirements
  const technicalQuestions: string[] = [];

  if (job.jobTitle.toLowerCase().includes("frontend") || job.jobTitle.toLowerCase().includes("react")) {
    technicalQuestions.push("Explain the difference between props and state in React.");
    technicalQuestions.push("What is the virtual DOM and how does it work?");
    technicalQuestions.push("How do you optimize React application performance?");
    technicalQuestions.push("Explain your experience with state management libraries.");
  }

  if (job.jobTitle.toLowerCase().includes("backend") || job.jobTitle.toLowerCase().includes("node")) {
    technicalQuestions.push("Explain the difference between REST and GraphQL APIs.");
    technicalQuestions.push("How do you handle authentication and authorization?");
    technicalQuestions.push("What strategies do you use for database optimization?");
    technicalQuestions.push("Explain your approach to API versioning.");
  }

  if (job.jobTitle.toLowerCase().includes("full")) {
    technicalQuestions.push("How do you architect a full-stack application?");
    technicalQuestions.push("Explain your experience with both frontend and backend technologies.");
    technicalQuestions.push("How do you ensure seamless integration between frontend and backend?");
  }

  // Add general technical questions based on skills found
  techSkills.slice(0, 3).forEach((skill) => {
    technicalQuestions.push(`Describe your experience with ${skill} and a project where you used it.`);
  });

  if (technicalQuestions.length < 5) {
    technicalQuestions.push("Walk me through your debugging process when you encounter a bug.");
    technicalQuestions.push("How do you stay current with new technologies?");
    technicalQuestions.push("Describe a technical challenge you faced and how you solved it.");
  }

  // Generate behavioral questions
  const behavioralQuestions: string[] = [
    "Tell me about yourself and your background.",
    "Describe a challenging project you worked on and how you handled it.",
    "Give an example of how you worked effectively in a team.",
    "Tell me about a time you had to learn something new quickly.",
    "Describe a situation where you had to meet a tight deadline.",
    "How do you prioritize tasks when you have multiple deadlines?",
    "Tell me about a time you disagreed with a team member and how you resolved it.",
    "Describe a time when you went above and beyond in your work.",
  ];

  // Generate HR questions
  const hrQuestions: string[] = [
    "Why do you want to work at this company?",
    "What interests you about this role?",
    `Why are you the best fit for this ${job.jobTitle} position?`,
    "Where do you see yourself in 5 years?",
    "What are your salary expectations?",
    "When can you start?",
    "Do you have any questions for us?",
    "What are your greatest strengths and weaknesses?",
  ];

  // Topics to revise
  const topicsToRevise: string[] = [...techSkills.slice(0, 5)];

  if (job.description) {
    const words = job.description.toLowerCase().split(/\s+/);
    const technicalTerms = words.filter((word) =>
      word.length > 4 &&
      TECHNICAL_SKILLS.some((skill) => skill.includes(word) || word.includes(skill))
    );
    topicsToRevise.push(...Array.from(new Set(technicalTerms)).slice(0, 3));
  }

  if (topicsToRevise.length < 3) {
    topicsToRevise.push("Review your resume thoroughly");
    topicsToRevise.push("Research the company background");
    topicsToRevise.push("Prepare questions about the role");
  }

  // Key concepts to understand
  const keyConcepts: string[] = [];

  if (job.description?.toLowerCase().includes("agile")) {
    keyConcepts.push("Agile methodology and Scrum practices");
  }
  if (job.description?.toLowerCase().includes("api") || job.description?.toLowerCase().includes("rest")) {
    keyConcepts.push("REST API design principles");
  }
  if (job.description?.toLowerCase().includes("database") || job.description?.toLowerCase().includes("sql")) {
    keyConcepts.push("Database design and SQL queries");
  }
  if (job.description?.toLowerCase().includes("cloud") || job.description?.toLowerCase().includes("aws")) {
    keyConcepts.push("Cloud computing fundamentals");
  }

  keyConcepts.push(`Core concepts of ${job.jobTitle}`);
  keyConcepts.push("Company products and services");
  keyConcepts.push("Recent company news and developments");

  return {
    technicalQuestions: [...new Set(technicalQuestions)].slice(0, 10),
    behavioralQuestions: [...new Set(behavioralQuestions)].slice(0, 8),
    hrQuestions: [...new Set(hrQuestions)].slice(0, 8),
    topicsToRevise: [...new Set(topicsToRevise)].slice(0, 8),
    keyConcepts: [...new Set(keyConcepts)].slice(0, 6),
  };
}
