import { BaseJobProvider } from "./baseProvider";
import type { RawJobData, SearchQuery } from "./types";
import type { JobSource } from "@workspace/db";

export class LinkedInProvider extends BaseJobProvider {
  getSourceName(): JobSource {
    return "linkedin";
  }

  getSourceDisplayName(): string {
    return "LinkedIn Jobs";
  }

  protected async generateMockJobs(query: SearchQuery): Promise<RawJobData[]> {
    const jobs: RawJobData[] = [];
    const count = Math.min(query.limit || 20, 50);

    const titles = [
      "Senior Software Engineer",
      "Full Stack Developer",
      "Frontend Engineer",
      "Backend Engineer",
      "DevOps Engineer",
      "Data Scientist",
      "Product Manager",
      "Engineering Manager",
    ];

    const companies = [
      "Google", "Microsoft", "Amazon", "Meta", "Apple", "Netflix", "Uber", "Airbnb",
      "Spotify", "Stripe", "Square", "Shopify", "Twilio", "Salesforce", "Adobe",
    ];

    const locations = [
      "San Francisco, CA", "New York, NY", "Seattle, WA", "Austin, TX",
      "Remote, USA", "Boston, MA", "Denver, CO", "Chicago, IL",
    ];

    const skills = [
      ["JavaScript", "TypeScript", "React", "Node.js"],
      ["Python", "Django", "PostgreSQL", "AWS"],
      ["Java", "Spring Boot", "Kubernetes", "Microservices"],
      ["Go", "Docker", "gRPC", "Redis"],
      ["React", "Vue.js", "CSS", "HTML"],
      ["Python", "TensorFlow", "PyTorch", "ML"],
    ];

    for (let i = 0; i < count; i++) {
      const titleIndex = i % titles.length;
      const companyIndex = (i * 3) % companies.length;
      const locationIndex = (i * 5) % locations.length;
      const skillSet = skills[i % skills.length];

      const remote = i % 4 === 0;
      const postedDaysAgo = Math.floor(Math.random() * 30);

      jobs.push({
        externalId: this.generateId(),
        source: this.getSourceName(),
        company: companies[companyIndex],
        companyLogo: `https://logo.clearbit.com/${companies[companyIndex].toLowerCase()}.com`,
        title: titles[titleIndex],
        description: `Join ${companies[companyIndex]} as a ${titles[titleIndex]}. Work on cutting-edge projects with talented engineers. Great benefits and growth opportunities.`,
        location: locations[locationIndex],
        remote,
        employmentType: i % 10 === 0 ? "contract" : "full_time",
        experienceLevel: titleIndex < 4 ? "senior" : titleIndex < 6 ? "mid" : "lead",
        salaryMin: 120000 + (titleIndex * 15000),
        salaryMax: 180000 + (titleIndex * 20000),
        skills: skillSet,
        technologies: skillSet.slice(0, 3),
        benefits: ["Health Insurance", "401k", "Remote Work", "Stock Options"],
        postedDate: new Date(Date.now() - postedDaysAgo * 24 * 60 * 60 * 1000),
        applicationUrl: `https://linkedin.com/jobs/view/${100000000 + i}`,
        companyWebsite: `https://careers.${companies[companyIndex].toLowerCase()}.com`,
      });
    }

    return this.filterJobs(jobs, query);
  }

  private filterJobs(jobs: RawJobData[], query: SearchQuery): RawJobData[] {
    return jobs.filter(job => {
      if (query.keywords && !this.matchKeywords(`${job.title} ${job.company} ${job.description}`, query.keywords)) {
        return false;
      }
      if (query.location && !job.location?.toLowerCase().includes(query.location.toLowerCase())) {
        return false;
      }
      if (query.remoteOnly && !job.remote) {
        return false;
      }
      if (query.employmentTypes?.length && job.employmentType && !query.employmentTypes.includes(job.employmentType)) {
        return false;
      }
      if (query.experienceLevels?.length && job.experienceLevel && !query.experienceLevels.includes(job.experienceLevel)) {
        return false;
      }
      return true;
    });
  }
}
