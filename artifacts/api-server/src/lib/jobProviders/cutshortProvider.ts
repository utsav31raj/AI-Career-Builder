import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class CutshortProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "cutshort";
  }

  getSourceDisplayName(): string {
    return "Cutshort";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 8, 50);

    const titles = [
      "Full Stack Developer", "React Developer", "Node.js Developer",
      "Python Developer", "DevOps Engineer", "Cloud Engineer",
    ];

    const companies = [
      "Tech Startup A", "Fintech B", "Edtech C", "Healthtech D",
    ];

    const locations = ["Bangalore", "Remote - India", "Pune"];

    for (let i = 0; i < count; i++) {
      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[i % companies.length],
        title: titles[i % titles.length],
        description: `Direct hiring opportunity. No middlemen.`,
        location: locations[i % locations.length],
        remote: i % 2 === 0,
        employmentType: "full_time",
        experienceLevel: i % 3 === 0 ? "senior" : "mid",
        salaryMin: 1000000 + (i * 100000),
        salaryMax: 2000000 + (i * 150000),
        skills: ["Modern Tech", "Agile", "Problem Solving"],
        technologies: ["React", "Node.js", "MongoDB"],
        benefits: ["Stock Options", "Remote Work", "Learning Budget"],
        postedDate: new Date(Date.now() - i * 2 * 24 * 60 * 60 * 1000),
        applicationUrl: `https://cutshort.io/job/${i}`,
      });
    }

    return jobs;
  }
}
