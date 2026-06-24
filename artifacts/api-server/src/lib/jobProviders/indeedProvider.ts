import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class IndeedProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "indeed";
  }

  getSourceDisplayName(): string {
    return "Indeed";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 15, 50);

    const titles = [
      "Software Developer",
      "Web Developer",
      "Application Developer",
      "Systems Engineer",
      "Cloud Engineer",
      "Mobile Developer",
    ];

    const companies = [
      "IBM", "Oracle", "Cisco", "VMware", "SAP", "Dell", "HP",
      "Intel", "NVIDIA", "Qualcomm", "Samsung", "T-Mobile",
    ];

    const locations = [
      "San Jose, CA", "Mountain View, CA", "Palo Alto, CA",
      "New York, NY", "Boston, MA", "Austin, TX", "Remote",
    ];

    for (let i = 0; i < count; i++) {
      const postedDaysAgo = Math.floor(Math.random() * 14);
      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[i % companies.length],
        title: titles[i % titles.length],
        description: `Looking for an experienced ${titles[i % titles.length]} to join our growing team.`,
        location: locations[i % locations.length],
        remote: i % 5 === 0,
        employmentType: "full_time",
        experienceLevel: i % 3 === 0 ? "senior" : "mid",
        salaryMin: 90000 + (i * 5000),
        salaryMax: 150000 + (i * 8000),
        skills: ["Java", "Python", "SQL", "Git", "Agile"],
        technologies: ["Java", "Spring", "PostgreSQL"],
        benefits: ["Medical", "Dental", "Vision"],
        postedDate: new Date(Date.now() - postedDaysAgo * 24 * 60 * 60 * 1000),
        applicationUrl: `https://indeed.com/viewjob?jk=${i}`,
      });
    }

    return jobs;
  }
}
