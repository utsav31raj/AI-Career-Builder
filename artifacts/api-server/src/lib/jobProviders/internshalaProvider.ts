import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class InternshalaProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "internshala";
  }

  getSourceDisplayName(): string {
    return "Internshala";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 10, 50);

    const titles = [
      "Software Development Intern", "Web Development Intern",
      "Data Science Intern", "Mobile App Development Intern",
      "UI/UX Design Intern", "Product Management Intern",
    ];

    const companies = [
      "Startup A", "Startup B", "Tech Corp", "InnovateCo",
      "Digital Solutions", "CloudFirst", "DataDriven Inc",
    ];

    const locations = [
      "Remote", "Bangalore", "Mumbai", "Delhi", "Hyderabad",
    ];

    for (let i = 0; i < count; i++) {
      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[i % companies.length],
        title: titles[i % titles.length],
        description: `${i + 3} months internship with stipend. Learn and grow with industry experts.`,
        location: locations[i % locations.length],
        remote: i % 3 === 0,
        employmentType: "internship",
        experienceLevel: "entry",
        salaryMin: 5000,
        salaryMax: 25000,
        skills: ["Programming", "Problem Solving", "Communication"],
        technologies: ["JavaScript", "Python", "React"],
        benefits: ["Certificate", "Letter of Recommendation", "PPO Opportunity"],
        postedDate: new Date(Date.now() - i * 24 * 60 * 60 * 1000),
        applicationUrl: `https://internshala.com/internship/detail/${i}`,
      });
    }

    return jobs;
  }
}
