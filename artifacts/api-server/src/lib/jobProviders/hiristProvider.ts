import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class HiristProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "hirist";
  }

  getSourceDisplayName(): string {
    return "Hirist";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 6, 50);

    const titles = [
      "SAP Consultant", "Salesforce Developer", "ServiceNow Admin",
      "Cloud Architect", "Data Architect",
    ];

    const companies = [
      "Consulting Firm A", "Enterprise B", "Services C",
    ];

    for (let i = 0; i < count; i++) {
      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[i % companies.length],
        title: titles[i % titles.length],
        description: `Enterprise consulting opportunity.`,
        location: "Mumbai",
        remote: false,
        employmentType: "full_time",
        experienceLevel: "senior",
        salaryMin: 1500000,
        salaryMax: 3000000,
        skills: ["Enterprise Software", "Consulting", "Communication"],
        technologies: ["SAP", "Salesforce", "Oracle"],
        benefits: ["Travel Allowance", "Bonus", "Medical"],
        postedDate: new Date(Date.now() - i * 6 * 24 * 60 * 60 * 1000),
        applicationUrl: `https://hirist.com/job/${i}`,
      });
    }

    return jobs;
  }
}
