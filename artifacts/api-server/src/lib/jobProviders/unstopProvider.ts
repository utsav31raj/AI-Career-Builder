import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class UnstopProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "unstop";
  }

  getSourceDisplayName(): string {
    return "Unstop";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 10, 50);

    const titles = [
      "Software Engineer Intern", "Data Analyst Intern",
      "Business Analyst", "Product Intern", "Research Intern",
    ];

    const companies = [
      "Google", "Microsoft", "Amazon", "Flipkart", "Razorpay",
      "Zerodha", "CRED", "PhonePe",
    ];

    for (let i = 0; i < count; i++) {
      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[i % companies.length],
        title: titles[i % titles.length],
        description: `Hiring challenge opportunity with ${companies[i % companies.length]}.`,
        location: i % 3 === 0 ? "Remote" : "Bangalore",
        remote: i % 3 === 0,
        employmentType: i % 4 === 0 ? "internship" : "full_time",
        experienceLevel: "entry",
        salaryMin: 800000,
        salaryMax: 1500000,
        skills: ["Problem Solving", "DSA", "Programming"],
        technologies: ["C++", "Python", "Java"],
        benefits: ["Hiring Challenge", "PPO"],
        postedDate: new Date(Date.now() - i * 3 * 24 * 60 * 60 * 1000),
        applicationUrl: `https://unstop.com/opportunity/${i}`,
      });
    }

    return jobs;
  }
}
