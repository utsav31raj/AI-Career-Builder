import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class WellfoundProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "wellfound";
  }

  getSourceDisplayName(): string {
    return "Wellfound (AngelList)";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 12, 50);

    const titles = [
      "Founding Engineer", "Senior Engineer", "Lead Developer",
      "Full Stack Engineer", "Platform Engineer", "ML Engineer",
    ];

    const companies = [
      "Series A Startup", "Y Combinator Co", "Growth Stage Inc",
      "Pre-seed Venture", "Stealth Startup", "Fintech Disruptor",
    ];

    const locations = [
      "San Francisco, CA", "New York, NY", "Remote - US",
      "Remote - Global", "Austin, TX",
    ];

    for (let i = 0; i < count; i++) {
      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[i % companies.length],
        title: titles[i % titles.length],
        description: `Early stage startup looking for passionate builders. Equity included.`,
        location: locations[i % locations.length],
        remote: i % 2 === 0,
        employmentType: "full_time",
        experienceLevel: i % 3 === 0 ? "senior" : "mid",
        salaryMin: 100000 + (i * 10000),
        salaryMax: 200000 + (i * 15000),
        skills: ["Full Stack", "System Design", "Startups"],
        technologies: ["TypeScript", "Node.js", "React", "PostgreSQL"],
        benefits: ["Equity", "Remote", "Unlimited PTO"],
        postedDate: new Date(Date.now() - i * 2 * 24 * 60 * 60 * 1000),
        applicationUrl: `https://wellfound.com/job/${i}`,
      });
    }

    return jobs;
  }
}
