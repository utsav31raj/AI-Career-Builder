import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class FounditProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "foundit";
  }

  getSourceDisplayName(): string {
    return "Foundit (Monster)";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 10, 50);

    const titles = [
      "Senior Developer", "Tech Lead", "Solutions Architect",
      "Project Manager", "Business Analyst",
    ];

    const companies = [
      "Legacy Corp", "Traditional Inc", "Enterprise Solutions",
      "Global Systems", "National Tech",
    ];

    for (let i = 0; i < count; i++) {
      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[i % companies.length],
        title: titles[i % titles.length],
        description: `Established company looking for experienced professionals.`,
        location: "Mumbai",
        remote: false,
        employmentType: "full_time",
        experienceLevel: "senior",
        salaryMin: 800000 + (i * 100000),
        salaryMax: 1600000 + (i * 150000),
        skills: ["Management", "Technical Leadership", "Communication"],
        technologies: ["Java", "Oracle", "Windows"],
        benefits: ["Pension", "Medical", "Leave"],
        postedDate: new Date(Date.now() - i * 5 * 24 * 60 * 60 * 1000),
        applicationUrl: `https://foundit.com/job/${i}`,
      });
    }

    return jobs;
  }
}
