// Job Aggregation Engine — fetches from multiple providers and deduplicates
import { providerRegistry } from "./jobProviders";
import type { RawJobData, SearchQuery, AggregatedJobData } from "./jobProviders/types";
import type { JobSource } from "@workspace/db";

export interface AggregationResult {
  jobs: AggregatedJobData[];
  totalFound: number;
  sources: Map<JobSource, number>;
  deduplicatedCount: number;
}

export interface DeduplicationKey {
  source: JobSource;
  externalId: string;
}

export function createDeduplicationKey(source: JobSource, externalId: string): string {
  return `${source}:${externalId}`;
}

export async function aggregateJobs(
  query: SearchQuery,
  sources?: JobSource[]
): Promise<AggregationResult> {
  const providers = sources?.length
    ? sources.map((s) => providerRegistry.getProvider(s)).filter((p): p is NonNullable<typeof p> => p !== undefined)
    : providerRegistry.getEnabledProviders();

  const allJobs: RawJobData[] = [];
  const sourceCounts = new Map<JobSource, number>();

  // Fetch from all providers
  const fetchPromises = providers.map(async (provider) => {
    try {
      const jobs = await provider.fetchJobs(query);
      return { sourceName: provider.getSourceName(), jobs };
    } catch {
      return { sourceName: provider.getSourceName(), jobs: [] as RawJobData[] };
    }
  });

  const results = await Promise.all(fetchPromises);

  for (const { sourceName, jobs } of results) {
    sourceCounts.set(sourceName, jobs.length);
    allJobs.push(...jobs);
  }

  // Deduplicate by external ID + source
  const seen = new Set<string>();
  const deduplicated: RawJobData[] = [];

  for (const job of allJobs) {
    const key = createDeduplicationKey(job.source, job.externalId);
    if (!seen.has(key)) {
      seen.add(key);
      deduplicated.push(job);
    }
  }

  // Convert to AggregatedJobData (with placeholder IDs for now)
  const aggregatedJobs: AggregatedJobData[] = deduplicated.map((job, index) => ({
    ...job,
    id: index + 1,
    isNew: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  return {
    jobs: aggregatedJobs,
    totalFound: allJobs.length,
    sources: sourceCounts,
    deduplicatedCount: deduplicated.length,
  };
}

export function filterJobsByQuery(jobs: AggregatedJobData[], query: SearchQuery): AggregatedJobData[] {
  return jobs.filter((job) => {
    if (query.keywords) {
      const searchText = `${job.title} ${job.company} ${job.description || ""}`.toLowerCase();
      const terms = query.keywords.toLowerCase().split(/\s+/);
      if (!terms.some((term) => searchText.includes(term))) {
        return false;
      }
    }

    if (query.location) {
      const jobLocation = (job.location || "").toLowerCase();
      const queryLocation = query.location.toLowerCase();
      if (!jobLocation.includes(queryLocation) && !queryLocation.includes(jobLocation)) {
        return false;
      }
    }

    if (query.remoteOnly && !job.remote) {
      return false;
    }

    if (query.employmentTypes?.length && job.employmentType) {
      if (!query.employmentTypes.includes(job.employmentType)) {
        return false;
      }
    }

    if (query.experienceLevels?.length && job.experienceLevel) {
      if (!query.experienceLevels.includes(job.experienceLevel)) {
        return false;
      }
    }

    if (query.salaryMin && job.salaryMax && job.salaryMax < query.salaryMin) {
      return false;
    }

    if (query.salaryMax && job.salaryMin && job.salaryMin > query.salaryMax) {
      return false;
    }

    if (query.skills?.length) {
      const jobSkills = [...(job.skills || []), ...(job.technologies || [])].map((s) => s.toLowerCase());
      const hasSkill = query.skills.some((s) => jobSkills.includes(s.toLowerCase()));
      if (!hasSkill) {
        return false;
      }
    }

    return true;
  });
}

export function sortJobsByRelevance(jobs: AggregatedJobData[]): AggregatedJobData[] {
  return [...jobs].sort((a, b) => {
    // Prioritize newer jobs
    const aDate = a.postedDate?.getTime() || 0;
    const bDate = b.postedDate?.getTime() || 0;
    return bDate - aDate;
  });
}

export function sortJobsByDate(jobs: AggregatedJobData[]): AggregatedJobData[] {
  return [...jobs].sort((a, b) => {
    const aDate = a.postedDate?.getTime() || 0;
    const bDate = b.postedDate?.getTime() || 0;
    return bDate - aDate;
  });
}

export function sortJobsBySalary(jobs: AggregatedJobData[]): AggregatedJobData[] {
  return [...jobs].sort((a, b) => {
    const aSalary = b.salaryMax || b.salaryMin || 0;
    const bSalary = a.salaryMax || a.salaryMin || 0;
    return bSalary - aSalary;
  });
}
