export interface EducationEntry {
  institution: string;
  degree: string;
  field?: string;
  year?: string;
}

export interface ExperienceEntry {
  company: string;
  title: string;
  duration?: string;
  bullets: string[];
}

export interface ProjectEntry {
  name: string;
  description: string;
  technologies: string[];
}

export interface ParsedResume {
  name: string | null;
  email: string | null;
  phone: string | null;
  skills: string[];
  education: EducationEntry[];
  experience: ExperienceEntry[];
  projects: ProjectEntry[];
  certifications: string[];
  completenessScore: number;
  suggestions: string[];
}

const KNOWN_SKILLS = [
  "javascript","typescript","python","java","c++","c#","go","rust","ruby","php","swift","kotlin","scala","r",
  "react","react.js","next.js","nextjs","vue","vue.js","angular","svelte","ember","backbone",
  "node.js","nodejs","express","express.js","fastapi","django","flask","spring","laravel","rails","asp.net",
  "html","html5","css","css3","sass","scss","tailwind","tailwindcss","bootstrap","material-ui","mui","shadcn",
  "postgresql","mysql","mongodb","sqlite","redis","elasticsearch","cassandra","dynamodb","supabase","firebase","mariadb",
  "graphql","rest","restful","grpc","websockets","oauth","jwt",
  "aws","gcp","azure","docker","kubernetes","terraform","ansible","jenkins","github actions","ci/cd","heroku","vercel","netlify",
  "git","github","gitlab","bitbucket","linux","bash","powershell",
  "tensorflow","pytorch","scikit-learn","pandas","numpy","matplotlib","opencv","keras","machine learning","deep learning","nlp","llm",
  "figma","sketch","adobe xd","photoshop","illustrator","canva",
  "jira","confluence","notion","slack","postman","vscode","intellij",
  "agile","scrum","kanban","tdd","bdd","devops","microservices","api",
  "excel","word","powerpoint","sql","nosql","orm","drizzle","prisma","sequelize","mongoose",
];

const SECTION_HEADERS = {
  skills: /^(technical\s+)?skills?(\s+&\s+tools?)?(\s+summary)?[\s:]*$/i,
  education: /^education(al\s+background)?[\s:]*$/i,
  experience: /^(work\s+)?(professional\s+)?(experience|employment|history)[\s:]*$/i,
  projects: /^(personal\s+|academic\s+|notable\s+|key\s+)?projects?(\s+&\s+work)?[\s:]*$/i,
  certifications: /^(certifications?|certificates?|licenses?|credentials?)[\s:]*$/i,
};

function cleanLine(line: string): string {
  return line.replace(/[^\x20-\x7E\u00C0-\u024F]/g, " ").replace(/\s+/g, " ").trim();
}

function detectSection(line: string): keyof typeof SECTION_HEADERS | null {
  const cleaned = cleanLine(line);
  for (const [section, regex] of Object.entries(SECTION_HEADERS)) {
    if (regex.test(cleaned)) return section as keyof typeof SECTION_HEADERS;
  }
  return null;
}

export function extractEmail(text: string): string | null {
  const match = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/);
  return match ? match[0].toLowerCase() : null;
}

export function extractPhone(text: string): string | null {
  const match = text.match(
    /(?:\+?1[\s\-.]?)?\(?\d{3}\)?[\s\-.]?\d{3}[\s\-.]?\d{4}/
  );
  return match ? match[0].trim() : null;
}

export function extractName(lines: string[], email: string | null): string | null {
  for (let i = 0; i < Math.min(5, lines.length); i++) {
    const line = cleanLine(lines[i]);
    if (!line) continue;
    if (email && line.toLowerCase().includes(email.toLowerCase())) continue;
    if (/^[\w\s'\-\.]{3,50}$/.test(line) && /^[A-Z]/.test(line)) {
      const wordCount = line.trim().split(/\s+/).length;
      if (wordCount >= 2 && wordCount <= 5) return line.trim();
    }
  }
  return null;
}

export function extractSkills(sectionText: string): string[] {
  const found = new Set<string>();
  const normalized = sectionText.toLowerCase();

  for (const skill of KNOWN_SKILLS) {
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(?<![a-z])${escaped}(?![a-z])`, "i");
    if (regex.test(normalized)) {
      found.add(skill
        .split(" ")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" "));
    }
  }

  const tokenized = sectionText
    .replace(/[,|•·\n]/g, " ")
    .split(/\s{2,}|\t/)
    .map((s) => s.replace(/[^a-zA-Z0-9.\-+# ]/g, "").trim())
    .filter((s) => s.length >= 2 && s.length <= 40 && /[a-zA-Z]/.test(s));

  for (const token of tokenized) {
    const lower = token.toLowerCase();
    if (KNOWN_SKILLS.includes(lower)) {
      found.add(token);
    }
  }

  return Array.from(found).sort();
}

export function extractEducation(sectionLines: string[]): EducationEntry[] {
  const results: EducationEntry[] = [];
  const degreeKeywords = /\b(bachelor|master|phd|doctorate|associate|b\.?s\.?|m\.?s\.?|b\.?e\.?|m\.?e\.?|b\.?a\.?|m\.?a\.?|b\.?tech|m\.?tech|mba|bca|mca|b\.?sc|m\.?sc)\b/i;
  const yearPattern = /\b(19|20)\d{2}\b/;

  let i = 0;
  while (i < sectionLines.length) {
    const line = cleanLine(sectionLines[i]);
    if (!line) { i++; continue; }

    const hasDegree = degreeKeywords.test(line);
    const hasYear = yearPattern.test(line);

    if (hasDegree || hasYear) {
      const degreeMatch = line.match(degreeKeywords);
      const yearMatch = line.match(yearPattern);
      const entry: EducationEntry = {
        institution: "",
        degree: degreeMatch ? degreeMatch[0] : "",
        year: yearMatch ? yearMatch[0] : undefined,
      };

      if (hasDegree) {
        entry.institution = i + 1 < sectionLines.length ? cleanLine(sectionLines[i + 1]) : "";
        entry.degree = line;
      } else {
        entry.institution = line;
        if (i + 1 < sectionLines.length) {
          const next = cleanLine(sectionLines[i + 1]);
          if (degreeKeywords.test(next)) {
            entry.degree = next;
            i++;
          }
        }
      }

      const inField = line.match(/in\s+([A-Za-z\s]+?)(?:\s*[-,]|$)/i);
      if (inField) entry.field = inField[1].trim();

      if (entry.institution || entry.degree) {
        results.push(entry);
      }
    }
    i++;
  }

  return results;
}

export function extractExperience(sectionLines: string[]): ExperienceEntry[] {
  const results: ExperienceEntry[] = [];
  const durationPattern = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|january|february|march|april|june|july|august|september|october|november|december)\b.{0,30}(20|19)\d{2}/i;
  const presentPattern = /present|current|now/i;

  let currentEntry: ExperienceEntry | null = null;

  for (const rawLine of sectionLines) {
    const line = cleanLine(rawLine);
    if (!line) continue;

    const hasDuration = durationPattern.test(line) || (line.includes("–") || line.includes("-")) && /\d{4}/.test(line);
    const hasPresent = presentPattern.test(line) && /\d{4}/.test(line);
    const isBullet = /^[•\-\*▸►▶]/.test(line) || /^\d+\./.test(line);
    const looksLikeTitle = /^[A-Z][a-z]/.test(line) && line.split(/\s+/).length <= 8 && !isBullet;

    if ((hasDuration || hasPresent) && looksLikeTitle) {
      if (currentEntry) results.push(currentEntry);
      currentEntry = { company: line, title: "", duration: line, bullets: [] };
    } else if (looksLikeTitle && !isBullet && (!currentEntry || !currentEntry.title)) {
      if (currentEntry && !currentEntry.title) {
        currentEntry.title = line;
      } else {
        if (currentEntry) results.push(currentEntry);
        currentEntry = { company: "", title: line, bullets: [] };
      }
    } else if (isBullet && currentEntry) {
      currentEntry.bullets.push(line.replace(/^[•\-\*▸►▶]\s*/, "").trim());
    } else if (currentEntry && line.length > 20) {
      if (!currentEntry.company) {
        currentEntry.company = line;
      } else {
        currentEntry.bullets.push(line);
      }
    }
  }

  if (currentEntry) results.push(currentEntry);
  return results.filter((e) => e.company || e.title);
}

export function extractProjects(sectionLines: string[]): ProjectEntry[] {
  const results: ProjectEntry[] = [];
  let currentProject: ProjectEntry | null = null;

  for (const rawLine of sectionLines) {
    const line = cleanLine(rawLine);
    if (!line) continue;

    const isBullet = /^[•\-\*▸►▶]/.test(line);
    const looksLikeTitle = /^[A-Z]/.test(line) && line.split(/\s+/).length <= 8 && !isBullet;

    if (looksLikeTitle) {
      if (currentProject) results.push(currentProject);
      currentProject = { name: line, description: "", technologies: [] };
    } else if (currentProject) {
      const desc = line.replace(/^[•\-\*▸►▶]\s*/, "").trim();
      if (!currentProject.description) {
        currentProject.description = desc;
      } else {
        const techs = desc.match(/\b(react|node|python|typescript|javascript|mongodb|postgres|redis|docker|aws|gcp|azure|express|nextjs|vue|angular|graphql|tailwind|flask|django|spring|firebase)\b/gi);
        if (techs) currentProject.technologies.push(...techs);
      }
    }
  }

  if (currentProject) results.push(currentProject);
  return results.filter((p) => p.name);
}

export function extractCertifications(sectionLines: string[]): string[] {
  return sectionLines
    .map(cleanLine)
    .filter((l) => l.length > 3)
    .map((l) => l.replace(/^[•\-\*]\s*/, "").trim())
    .filter(Boolean);
}

export function computeCompleteness(parsed: Omit<ParsedResume, "completenessScore" | "suggestions">): {
  score: number;
  suggestions: string[];
} {
  const checks: Array<{ label: string; weight: number; pass: boolean; suggestion: string }> = [
    { label: "name", weight: 15, pass: !!parsed.name, suggestion: "Add your full name at the top of the resume" },
    { label: "email", weight: 15, pass: !!parsed.email, suggestion: "Include a professional email address" },
    { label: "phone", weight: 10, pass: !!parsed.phone, suggestion: "Add a phone number for recruiters to reach you" },
    { label: "skills", weight: 20, pass: parsed.skills.length >= 3, suggestion: "Add a Skills section with at least 3 technologies" },
    { label: "education", weight: 15, pass: parsed.education.length > 0, suggestion: "Include your educational background (degree, institution, year)" },
    { label: "experience", weight: 20, pass: parsed.experience.length > 0, suggestion: "Add work experience entries with company, title, and bullet points" },
    { label: "projects", weight: 10, pass: parsed.projects.length > 0, suggestion: "Showcase personal or academic projects with descriptions" },
    { label: "certifications", weight: 5, pass: parsed.certifications.length > 0, suggestion: "Consider adding relevant certifications to stand out" },
  ];

  const total = checks.reduce((sum, c) => sum + c.weight, 0);
  const earned = checks.filter((c) => c.pass).reduce((sum, c) => sum + c.weight, 0);
  const score = Math.round((earned / total) * 100);
  const suggestions = checks.filter((c) => !c.pass).map((c) => c.suggestion);

  if (parsed.experience.length > 0) {
    const hasWeakBullets = parsed.experience.some((e) => e.bullets.length === 0);
    if (hasWeakBullets) suggestions.push("Add bullet points describing your responsibilities and achievements in each role");
  }
  if (parsed.skills.length > 0 && parsed.skills.length < 6) {
    suggestions.push("Expand your skills section — most strong resumes list 6+ relevant technologies");
  }

  return { score, suggestions };
}

export function parseResumeText(text: string): ParsedResume {
  const lines = text.split("\n").map(cleanLine).filter((l) => l.length > 0);

  const email = extractEmail(text);
  const phone = extractPhone(text);
  const name = extractName(lines, email);

  type Section = keyof typeof SECTION_HEADERS;
  const sections: Record<Section, string[]> = {
    skills: [],
    education: [],
    experience: [],
    projects: [],
    certifications: [],
  };

  let currentSection: Section | null = null;

  for (const line of lines) {
    const detected = detectSection(line);
    if (detected) {
      currentSection = detected;
      continue;
    }
    if (currentSection) {
      sections[currentSection].push(line);
    }
  }

  const skills = extractSkills(sections.skills.join("\n") + "\n" + text);
  const education = extractEducation(sections.education);
  const experience = extractExperience(sections.experience);
  const projects = extractProjects(sections.projects);
  const certifications = extractCertifications(sections.certifications);

  const { score, suggestions } = computeCompleteness({
    name, email, phone, skills, education, experience, projects, certifications,
  });

  return { name, email, phone, skills, education, experience, projects, certifications, completenessScore: score, suggestions };
}
