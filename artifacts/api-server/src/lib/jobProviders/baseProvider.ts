import type { JobProvider, RawJobData, SearchQuery } from "./types";
import type { JobSource, EmploymentType, ExperienceLevel } from "@workspace/db";

export abstract class BaseJobProvider implements JobProvider {
  abstract getSourceName(): JobSource;
  abstract getSourceDisplayName(): string;

  async fetchJobs(query: SearchQuery): Promise<RawJobData[]> {
    return this.generateMockJobs(query);
  }

  normalizeJob(rawJob: Record<string, unknown>): RawJobData {
    return {
      externalId: String(rawJob.id || rawJob.externalId || ""),
      source: this.getSourceName(),
      company: String(rawJob.company || "Unknown Company"),
      companyLogo: rawJob.companyLogo ? String(rawJob.companyLogo) : undefined,
      title: String(rawJob.title || "Untitled Position"),
      description: rawJob.description ? String(rawJob.description) : undefined,
      location: rawJob.location ? String(rawJob.location) : undefined,
      remote: Boolean(rawJob.remote),
      employmentType: rawJob.employmentType as EmploymentType | undefined,
      experienceLevel: rawJob.experienceLevel as ExperienceLevel | undefined,
      salaryMin: rawJob.salaryMin ? Number(rawJob.salaryMin) : undefined,
      salaryMax: rawJob.salaryMax ? Number(rawJob.salaryMax) : undefined,
      skills: Array.isArray(rawJob.skills) ? rawJob.skills as string[] : [],
      technologies: Array.isArray(rawJob.technologies) ? rawJob.technologies as string[] : [],
      benefits: Array.isArray(rawJob.benefits) ? rawJob.benefits as string[] : [],
      postedDate: rawJob.postedDate ? new Date(rawJob.postedDate as string) : undefined,
      applicationUrl: String(rawJob.applicationUrl || rawJob.url || "#"),
      companyWebsite: rawJob.companyWebsite ? String(rawJob.companyWebsite) : undefined,
      jobType: rawJob.jobType ? String(rawJob.jobType) : undefined,
    };
  }

  protected abstract generateMockJobs(query: SearchQuery): Promise<RawJobData[]>;

  protected generateId(): string {
    return `${this.getSourceName()}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  protected matchKeywords(text: string, keywords?: string): boolean {
    if (!keywords) return true;
    const lowerText = text.toLowerCase();
    const terms = keywords.toLowerCase().split(/\s+/);
    return terms.some(term => lowerText.includes(term));
  }
}


export { BaseJobProvider }