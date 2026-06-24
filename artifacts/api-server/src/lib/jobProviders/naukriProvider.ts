import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class NaukriProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "naukri";
  }

  getSourceDisplayName(): string {
    return "Naukri.com";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 20, 50);

    const titles = [
      "Software Engineer", "Senior Software Engineer", "Technical Lead",
      "Java Developer", ".NET Developer", "Python Developer",
      "Frontend Developer", "Backend Developer", "Full Stack Developer",
    ];

    const companies = [
      "TCS", "Infosys", "Wipro", "HCL", "Tech Mahindra", "Cognizant",
      "Accenture", "Capgemini", "LTI", "Mindtree", "Mphasis",
    ];

    const locations = [
      "Bangalore", "Mumbai", "Delhi NCR", "Hyderabad", "Pune",
      "Chennai", "Kolkata", "Remote - India",
    ];

    for (let i = 0; i < count; i++) {
      const postedDaysAgo = Math.floor(Math.random() * 7);
      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[i % companies.length],
        title: titles[i % titles.length],
        description: `Opportunity for ${titles[i % titles.length]} at ${companies[i % companies.length]}. Great learning and growth prospects.`,
        location: locations[i % locations.length],
        remote: locations[i % locations.length].includes("Remote"),
        employmentType: "full_time",
        experienceLevel: i % 4 === 0 ? "senior" : i % 4 === 1 ? "mid" : "junior",
        salaryMin: 600000 + (i * 100000),
        salaryMax: 1200000 + (i * 150000),
        skills: ["Java", "Spring", "SQL", "JavaScript", "AWS"],
        technologies: ["Java", "React", "MySQL"],
        benefits: ["Health Insurance", "Provident Fund", "Gratuity"],
        postedDate: new Date(Date.now() - postedDaysAgo * 24 * 60 * 60 * 1000),
        applicationUrl: `https://naukri.com/job-listings-${i}`,
      });
    }

    return jobs;
  }
}
