import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class YCProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "yc";
  }

  getSourceDisplayName(): string {
    return "YC Work at a Startup";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 10, 50);

    const titles = [
      "Founding Engineer", "Early Engineer", "Technical Co-founder",
      "Principal Engineer", "Staff Engineer",
    ];

    const companies = [
      "YC W24 Batch Co", "YC S23 Startup", "YC W23 Grad",
      "YC Top Company", "YC Rising Star",
    ];

    const locations = ["San Francisco, CA", "Remote - US", "New York, NY"];

    for (let i = 0; i < count; i++) {
      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[i % companies.length],
        title: titles[i % titles.length],
        description: `Join a YC-backed startup. Significant equity. High impact role.`,
        location: locations[i % locations.length],
        remote: i % 2 === 0,
        employmentType: "full_time",
        experienceLevel: "senior",
        salaryMin: 120000 + (i * 10000),
        salaryMax: 220000 + (i * 20000),
        skills: ["Startups", "Full Stack", "Ownership"],
        technologies: ["TypeScript", "React", "Node.js", "AWS"],
        benefits: ["Significant Equity", "Remote", "Fast Growth"],
        postedDate: new Date(Date.now() - i * 3 * 24 * 60 * 60 * 1000),
        applicationUrl: `https://www.ycombinator.com/companies/job/${i}`,
      });
    }

    return jobs;
  }
}
