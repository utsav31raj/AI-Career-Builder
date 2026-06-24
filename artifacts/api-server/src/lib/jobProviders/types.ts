import type { JobSource, EmploymentType, ExperienceLevel } from "@workspace/db";

export interface SearchQuery {
  keywords?: string;
  location?: string;
  employmentTypes?: EmploymentType[];
  experienceLevels?: ExperienceLevel[];
  remoteOnly?: boolean;
  salaryMin?: number;
  salaryMax?: number;
  skills?: string[];
  limit?: number;
  offset?: number;
}

export interface RawJobData {
  externalId: string;
  source: JobSource;
  company: string;
  companyLogo?: string;
  title: string;
  description?: string;
  location?: string;
  remote?: boolean;
  employmentType?: EmploymentType;
  experienceLevel?: ExperienceLevel;
  salaryMin?: number;
  salaryMax?: number;
  skills?: string[];
  technologies?: string[];
  benefits?: string[];
  postedDate?: Date;
  applicationUrl: string;
  companyWebsite?: string;
  jobType?: string;
}

export interface AggregatedJobData extends RawJobData {
  id: number;
  isNew: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface JobProvider {
  fetchJobs(query: SearchQuery): Promise<RawJobData[]>;
  normalizeJob(rawJob: Record<string, unknown>): RawJobData;
  getSourceName(): JobSource;
  getSourceDisplayName(): string;
}

export interface ProviderRegistry {
  getProvider(source: JobSource): JobProvider | undefined;
  getAllProviders(): JobProvider[];
  getEnabledProviders(): JobProvider[];
}

export interface JobRankingResult {
  matchScore: number;
  recommendationCategory: "apply_immediately" | "good_fit" | "low_priority";
  strengths: string[];
  missingSkills: string[];
  explanation: string;
}

export interface FeedSection {
  id: string;
  title: string;
  description: string;
  jobs: AggregatedJobData[];
  totalCount: number;
}
