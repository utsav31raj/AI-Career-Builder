// Resume-to-Job Matching Engine — pure algorithmic scoring, no AI dependencies.
// Scoring weights: skills 40% | tech 25% | experience 15% | education 10% | keywords 10%

// ─── Skill dictionaries ───────────────────────────────────────────────────────

const TECH_SKILLS_LIST = [
  // Languages
  "javascript","typescript","python","java","c++","c#","go","rust","ruby","php",
  "swift","kotlin","scala","dart","elixir","haskell","r","matlab","bash","powershell",
  "sql","cobol","perl","lua","assembly","solidity",
  // Frameworks / Libraries
  "react","vue","angular","svelte","next.js","nextjs","nuxt","remix","astro","ember",
  "express","fastapi","django","flask","spring","laravel","rails","asp.net","nestjs",
  "node.js","nodejs","tailwind","bootstrap","material-ui","mui","shadcn","jquery",
  // Databases
  "postgresql","postgres","mysql","mongodb","sqlite","redis","elasticsearch","cassandra",
  "dynamodb","supabase","firebase","mariadb","neo4j","cockroachdb","clickhouse","couchdb",
  "influxdb","timescaledb","snowflake","databricks",
  // Cloud / DevOps
  "aws","gcp","azure","docker","kubernetes","k8s","terraform","ansible","jenkins",
  "github actions","circleci","argocd","helm","prometheus","grafana","datadog",
  "heroku","vercel","netlify","cloudflare","digitalocean","ci/cd",
  // Data / ML
  "tensorflow","pytorch","scikit-learn","pandas","numpy","keras","opencv","spark",
  "hadoop","airflow","dbt","tableau","power bi","looker","kafka","flink","mlflow",
  "machine learning","deep learning","nlp","llm",
  // Mobile
  "ios","android","react native","flutter","expo","swiftui","jetpack compose","xamarin",
  // Tools
  "git","github","gitlab","bitbucket","linux","webpack","vite","jest","pytest",
  "cypress","selenium","playwright","storybook","eslint","gradle","maven",
  "jira","figma","postman","swagger","graphql","grpc","oauth","jwt","websockets",
  // Other
  "html","html5","css","css3","sass","scss","rest","restful","api",
];

const NON_TECH_SKILLS_LIST = [
  "agile","scrum","kanban","devops","sre","microservices","distributed systems",
  "system design","cloud native","serverless","event-driven","tdd","bdd",
  "communication","leadership","mentoring","problem solving","critical thinking",
  "product management","project management","stakeholder management","architecture",
  "ci/cd","data analysis","data engineering","data science","business intelligence",
];

const ALL_SKILLS_LIST = [...TECH_SKILLS_LIST, ...NON_TECH_SKILLS_LIST];
const TECH_SKILLS_SET = new Set(TECH_SKILLS_LIST.map((s) => s.toLowerCase()));
const ALL_SKILLS_SET = new Set(ALL_SKILLS_LIST.map((s) => s.toLowerCase()));

// Aliases normalize variants to a canonical form for comparison
const SKILL_ALIASES: Record<string, string> = {
  nodejs: "node.js",
  "node.js": "node.js",
  node: "node.js",
  nextjs: "next.js",
  reactjs: "react",
  vuejs: "vue",
  "vue.js": "vue",
  "react.js": "react",
  postgres: "postgresql",
  k8s: "kubernetes",
  golang: "go",
  py: "python",
  js: "javascript",
  ts: "typescript",
  "scikit learn": "scikit-learn",
  sklearn: "scikit-learn",
  "react native": "react native",
  "github actions": "github actions",
  "machine learning": "machine learning",
  "deep learning": "deep learning",
  ml: "machine learning",
  dl: "deep learning",
  "power bi": "power bi",
  "c plus plus": "c++",
  cpp: "c++",
  csharp: "c#",
  "c sharp": "c#",
};

function normalizeSkill(s: string): string {
  const lower = s.toLowerCase().trim();
  return SKILL_ALIASES[lower] ?? lower;
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function extractSkillsFromText(text: string): { all: Set<string>; tech: Set<string> } {
  const plain = stripHtml(text).toLowerCase();
  const all = new Set<string>();
  const tech = new Set<string>();

  for (const skill of ALL_SKILLS_SET) {
    const escaped = escapeRegex(skill).replace(/\s+/g, "\\s+");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(plain)) {
      const norm = normalizeSkill(skill);
      all.add(norm);
      if (TECH_SKILLS_SET.has(skill)) tech.add(norm);
    }
  }

  return { all, tech };
}

// ─── Seniority detection ──────────────────────────────────────────────────────

const SENIORITY_LEVELS = [
  { level: 5, re: /\b(vp|vice\s+president|director|head\s+of)\b/i },
  { level: 4, re: /\b(principal|architect|distinguished|fellow)\b/i },
  { level: 3, re: /\b(staff|tech\s+lead|lead\s+engineer|senior\s+staff)\b/i },
  { level: 2, re: /\b(senior|sr\.?)\b/i },
  { level: 1, re: /\b(mid[\s\-]?level|intermediate|associate)\b/i },
  { level: 0, re: /\b(junior|jr\.?|entry[\s\-]?level|new\s+grad|intern|apprentice)\b/i },
];

function extractSeniority(text: string): number | null {
  for (const { level, re } of SENIORITY_LEVELS) {
    if (re.test(text)) return level;
  }
  return null;
}

// ─── Education detection ──────────────────────────────────────────────────────

function extractEducationLevel(text: string): number {
  const lower = text.toLowerCase();
  if (/\bph\.?d\b|\bdoctoral?\b|\bdoctorate\b/.test(lower)) return 3;
  if (/\bmaster['']?s?\b|\bm\.?s\.?\b|\bm\.?a\.?\b|\bmba\b/.test(lower)) return 2;
  if (/\bbachelor['']?s?\b|\bb\.?s\.?\b|\bb\.?a\.?\b|\bundergrad/.test(lower)) return 1;
  return 0;
}

// ─── Keyword tokenizer ────────────────────────────────────────────────────────

const STOP_WORDS = new Set([
  "the","and","for","are","but","not","you","all","can","was","one","our","had",
  "his","this","that","with","have","from","they","will","would","there","their",
  "what","out","about","who","which","when","been","more","also","into","than",
  "then","team","work","role","your","job","looking","working","position","using",
  "use","able","including","across","within","each","some","very","just","well",
  "both","being","were","has","its","where","does","how","while","after","before",
  "such","between","should","may","must","need","help","make","high","strong",
  "great","good","best","ability","skills","experience","years","knowledge",
]);

function tokenize(text: string): Set<string> {
  const plain = stripHtml(text).toLowerCase().replace(/[^a-z0-9\s]/g, " ");
  return new Set(
    plain
      .split(/\s+/)
      .filter((w) => w.length >= 5 && !STOP_WORDS.has(w))
  );
}

// ─── Public types ─────────────────────────────────────────────────────────────

export interface ResumeInput {
  skills: string[];
  education: Array<{ degree?: string | null; institution?: string | null; field?: string | null; year?: string | null }>;
  experience: Array<{ title?: string | null; company?: string | null; bullets?: string[] | null }>;
  extractedText: string | null;
}

export interface JobInput {
  jobTitle: string;
  description: string | null;
}

export interface MatchResult {
  totalScore: number;
  skillsScore: number;
  techScore: number;
  experienceScore: number;
  educationScore: number;
  keywordScore: number;
  matchedSkills: string[];
  matchedTech: string[];
  matchedKeywords: string[];
  missingSkills: string[];
  missingTech: string[];
  missingKeywords: string[];
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
}

// ─── Core scoring function ────────────────────────────────────────────────────

export function computeMatch(resume: ResumeInput, job: JobInput): MatchResult {
  const jobText = [job.jobTitle, job.description ?? ""].join(" ");

  // 1. Extract skills from job description
  const { all: jobAllSkills, tech: jobTechSkills } = extractSkillsFromText(jobText);
  const resumeSkillsNorm = new Set(resume.skills.map(normalizeSkill));

  // Skills match (40 pts)
  const matchedSkillsArr = [...jobAllSkills].filter((s) => resumeSkillsNorm.has(s));
  const missingSkillsArr = [...jobAllSkills]
    .filter((s) => !resumeSkillsNorm.has(s) && !TECH_SKILLS_SET.has(s))
    .slice(0, 8);

  let skillsScore: number;
  if (jobAllSkills.size === 0) {
    skillsScore = 20; // neutral — job has no detectable skills listed
  } else {
    skillsScore = Math.round((matchedSkillsArr.length / jobAllSkills.size) * 40);
  }

  // 2. Tech match (25 pts)
  const resumeTechNorm = new Set([...resumeSkillsNorm].filter((s) => TECH_SKILLS_SET.has(s)));
  const matchedTechArr = [...jobTechSkills].filter((s) => resumeTechNorm.has(s));
  const missingTechArr = [...jobTechSkills].filter((s) => !resumeTechNorm.has(s)).slice(0, 8);

  let techScore: number;
  if (jobTechSkills.size === 0) {
    techScore = 12; // neutral
  } else {
    techScore = Math.round((matchedTechArr.length / jobTechSkills.size) * 25);
  }

  // 3. Experience match (15 pts)
  const jobSeniority = extractSeniority(
    job.jobTitle + " " + stripHtml(job.description ?? "").substring(0, 600)
  );
  const resumeSeniority = extractSeniority(
    resume.experience.map((e) => e.title ?? "").join(" ")
  );

  let experienceScore: number;
  if (jobSeniority === null) {
    experienceScore = 10; // no seniority signal → neutral
  } else if (resumeSeniority === null) {
    experienceScore = 8; // unknown resume seniority → slight penalize
  } else if (resumeSeniority >= jobSeniority) {
    experienceScore = 15;
  } else if (resumeSeniority === jobSeniority - 1) {
    experienceScore = 10;
  } else if (resumeSeniority === jobSeniority - 2) {
    experienceScore = 5;
  } else {
    experienceScore = 2;
  }

  // 4. Education match (10 pts)
  const jobEduLevel = extractEducationLevel(stripHtml(job.description ?? ""));
  const resumeEduLevel = Math.max(
    0,
    ...resume.education.map((e) => extractEducationLevel(e.degree ?? ""))
  );

  let educationScore: number;
  if (jobEduLevel === 0) {
    educationScore = 8; // no requirement mentioned → mostly neutral
  } else if (resumeEduLevel >= jobEduLevel) {
    educationScore = 10;
  } else if (resumeEduLevel === jobEduLevel - 1) {
    educationScore = 5;
  } else {
    educationScore = 2;
  }

  // 5. Keyword overlap (10 pts)
  const resumeWords = tokenize(resume.extractedText ?? resume.skills.join(" "));
  const jobWords = tokenize(jobText);
  const matchedKwSet = new Set([...resumeWords].filter((w) => jobWords.has(w)));
  const matchedKeywords = [...matchedKwSet].slice(0, 10);
  const missingKeywords = [...jobWords]
    .filter((w) => !resumeWords.has(w) && !ALL_SKILLS_SET.has(w) && w.length >= 6)
    .slice(0, 6);

  const keywordScore = Math.min(10, Math.round(matchedKwSet.size / 5));

  const totalScore = Math.min(
    100,
    skillsScore + techScore + experienceScore + educationScore + keywordScore
  );

  // ─── Explanations ─────────────────────────────────────────────────────────

  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const recommendations: string[] = [];

  // Strengths
  if (matchedTechArr.length >= 3) {
    strengths.push(
      `Strong tech alignment: ${matchedTechArr.slice(0, 3).map((s) => s).join(", ")}`
    );
  } else if (matchedTechArr.length > 0) {
    strengths.push(`Tech overlap found: ${matchedTechArr.join(", ")}`);
  }
  if (matchedSkillsArr.length >= 3) {
    strengths.push(`${matchedSkillsArr.length} of your skills appear in this job listing`);
  }
  if (experienceScore >= 13) {
    strengths.push("Your seniority level aligns well with this role");
  }
  if (educationScore === 10 && jobEduLevel > 0) {
    strengths.push("You meet the stated education requirements");
  }
  if (keywordScore >= 7) {
    strengths.push("Your resume language closely mirrors this job description");
  }
  if (jobAllSkills.size === 0 && jobTechSkills.size === 0) {
    strengths.push("No specific skills listed — this may be a broad search");
  }

  // Weaknesses
  if (missingTechArr.length >= 3) {
    weaknesses.push(
      `You may lack ${missingTechArr.length} required technologies: ${missingTechArr.slice(0, 3).join(", ")}`
    );
  } else if (missingTechArr.length > 0) {
    weaknesses.push(`Missing technology: ${missingTechArr.join(", ")}`);
  }
  if (jobSeniority !== null && resumeSeniority !== null && resumeSeniority < jobSeniority - 1) {
    weaknesses.push("This role appears to require a higher seniority level than your resume reflects");
  }
  if (educationScore <= 2 && jobEduLevel > 0) {
    const reqDegree = ["", "bachelor's", "master's", "PhD"][jobEduLevel] ?? "";
    weaknesses.push(`This role requires a ${reqDegree} degree`);
  }
  if (keywordScore <= 2 && (resume.extractedText?.length ?? 0) < 300) {
    weaknesses.push("Your resume appears short — adding more detail could improve keyword matches");
  }
  if (missingSkillsArr.length >= 3) {
    weaknesses.push(
      `${missingSkillsArr.length} skills in the job description aren't found in your resume`
    );
  }

  // Recommendations
  if (missingTechArr.length > 0) {
    recommendations.push(
      `Learn or list these technologies: ${missingTechArr.slice(0, 3).join(", ")}`
    );
  }
  if (missingSkillsArr.length > 0) {
    recommendations.push(
      `Add to your resume if applicable: ${missingSkillsArr.slice(0, 3).join(", ")}`
    );
  }
  if (jobSeniority !== null && resumeSeniority !== null && resumeSeniority < jobSeniority) {
    recommendations.push(
      "Highlight leadership impact and scope in your experience to match the seniority level"
    );
  }
  if (educationScore < 5 && jobEduLevel === 2) {
    recommendations.push(
      "Consider relevant certifications or a master's program to strengthen credentials"
    );
  }
  if (keywordScore < 4 && jobWords.size > 20) {
    recommendations.push(
      "Tailor your resume to include language from this job description"
    );
  }
  if (matchedSkillsArr.length > 0 && resumeSkillsNorm.size < 5) {
    recommendations.push(
      "Expand your skills section to list all technologies you know"
    );
  }
  if (totalScore >= 80 && recommendations.length === 0) {
    const highlight = matchedTechArr.slice(0, 2).join(" and ");
    recommendations.push(
      `Strong match — apply and tailor your cover letter to highlight${highlight ? `: ${highlight}` : " your matching skills"}`
    );
  }

  return {
    totalScore,
    skillsScore,
    techScore,
    experienceScore,
    educationScore,
    keywordScore,
    matchedSkills: matchedSkillsArr,
    matchedTech: matchedTechArr,
    matchedKeywords,
    missingSkills: missingSkillsArr,
    missingTech: missingTechArr,
    missingKeywords,
    strengths,
    weaknesses,
    recommendations,
  };
}
