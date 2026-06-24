import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class GlassdoorProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "glassdoor";
  }

  getSourceDisplayName(): string {
    return "Glassdoor";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 15, 50);

    const titles = [
      "Software Engineer", "Data Engineer", "QA Engineer",
      "Site Reliability Engineer", "Security Engineer", "Platform Engineer",
    ];

    const companies = [
      "JPMorgan", "Goldman Sachs", "Morgan Stanley", "Bank of America",
      "Deloitte", "PwC", "Ernst & Young", "KPMG",
    ];

    for (let i = 0; i < count; i++) {
      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[i % companies.length],
        title: titles[i % titles.length],
        description: `Join a leading organization with great career growth opportunities.`,
        location: "New York, NY",
        remote: false,
        employmentType: "full_time",
        experienceLevel: "mid",
        salaryMin: 110000 + (i * 5000),
        salaryMax: 180000 + (i * 10000),
        skills: ["Programming", "Problem Solving", "Communication"],
        technologies: ["Java", "Python", "SQL"],
        benefits: ["401k", "Health Insurance", "Bonus"],
        postedDate: new Date(Date.now() - i * 4 * 24 * 60 * 60 * 1000),
        applicationUrl: `https://glassdoor.com/job-listing/${i}`,
      });
    }

    return jobs;
  }
}
