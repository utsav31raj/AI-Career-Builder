export interface FetchedJob {
  externalId: string;
  companyName: string;
  jobTitle: string;
  location: string | null;
  employmentType: string | null;
  remoteStatus: "remote" | "hybrid" | "onsite";
  description: string | null;
  applyUrl: string;
  source: "greenhouse" | "lever";
  datePosted: Date | null;
}

const GREENHOUSE_COMPANIES: Array<{ slug: string; name: string }> = [
  { slug: "airbnb", name: "Airbnb" },
  { slug: "brex", name: "Brex" },
  { slug: "gusto", name: "Gusto" },
  { slug: "plaid", name: "Plaid" },
  { slug: "amplitude", name: "Amplitude" },
  { slug: "lattice", name: "Lattice" },
  { slug: "retool", name: "Retool" },
  { slug: "mercury", name: "Mercury" },
  { slug: "ramp", name: "Ramp" },
  { slug: "notion", name: "Notion" },
  { slug: "stripe", name: "Stripe" },
  { slug: "coinbase", name: "Coinbase" },
  { slug: "databricks", name: "Databricks" },
  { slug: "gitlab", name: "GitLab" },
  { slug: "robinhood", name: "Robinhood" },
  { slug: "figma", name: "Figma" },
];

const LEVER_COMPANIES: Array<{ slug: string; name: string }> = [
  { slug: "netflix", name: "Netflix" },
  { slug: "airtable", name: "Airtable" },
  { slug: "hashicorp", name: "HashiCorp" },
  { slug: "netlify", name: "Netlify" },
  { slug: "rippling", name: "Rippling" },
  { slug: "ironclad", name: "Ironclad" },
  { slug: "vercel", name: "Vercel" },
  { slug: "cloudflare", name: "Cloudflare" },
  { slug: "carta", name: "Carta" },
  { slug: "benchling", name: "Benchling" },
];

function detectRemoteStatus(
  location: string | null,
  extra: string | null = ""
): "remote" | "hybrid" | "onsite" {
  const combined = `${location ?? ""} ${extra ?? ""}`.toLowerCase();
  if (/\bremote\b|anywhere|work from home|\bwfh\b/.test(combined)) return "remote";
  if (/\bhybrid\b/.test(combined)) return "hybrid";
  return "onsite";
}

interface GreenhouseJob {
  id: number;
  title: string;
  updated_at: string;
  location: { name: string };
  absolute_url: string;
  content?: string;
}

interface LeverJob {
  id: string;
  text: string;
  createdAt: number;
  categories: { location?: string; commitment?: string; team?: string };
  hostedUrl: string;
  descriptionPlain?: string;
  description?: string;
}

async function fetchGreenhouseJobs(
  slug: string,
  companyName: string
): Promise<FetchedJob[]> {
  const url = `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs?content=true`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: { "User-Agent": "CareerHub/1.0" },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data = (await response.json()) as { jobs: GreenhouseJob[] };
  return (data.jobs ?? []).map((job) => ({
    externalId: `greenhouse_${job.id}`,
    companyName,
    jobTitle: job.title,
    location: job.location?.name ?? null,
    employmentType: null,
    remoteStatus: detectRemoteStatus(job.location?.name, job.title),
    description: job.content ?? null,
    applyUrl: job.absolute_url,
    source: "greenhouse" as const,
    datePosted: job.updated_at ? new Date(job.updated_at) : null,
  }));
}

async function fetchLeverJobs(
  slug: string,
  companyName: string
): Promise<FetchedJob[]> {
  const url = `https://api.lever.co/v0/postings/${slug}?mode=json`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    headers: { "User-Agent": "CareerHub/1.0" },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data = (await response.json()) as LeverJob[];
  return (Array.isArray(data) ? data : []).map((job) => ({
    externalId: `lever_${job.id}`,
    companyName,
    jobTitle: job.text,
    location: job.categories?.location ?? null,
    employmentType: job.categories?.commitment ?? null,
    remoteStatus: detectRemoteStatus(job.categories?.location ?? null, job.text),
    description: job.descriptionPlain ?? job.description ?? null,
    applyUrl: job.hostedUrl,
    source: "lever" as const,
    datePosted: job.createdAt ? new Date(job.createdAt) : null,
  }));
}

export async function fetchAllJobs(): Promise<{
  jobs: FetchedJob[];
  errors: string[];
}> {
  const jobs: FetchedJob[] = [];
  const errors: string[] = [];

  const tasks = [
    ...GREENHOUSE_COMPANIES.map(({ slug, name }) =>
      fetchGreenhouseJobs(slug, name)
        .then((j) => jobs.push(...j))
        .catch((err) =>
          errors.push(`Greenhouse/${name}: ${err instanceof Error ? err.message : String(err)}`)
        )
    ),
    ...LEVER_COMPANIES.map(({ slug, name }) =>
      fetchLeverJobs(slug, name)
        .then((j) => jobs.push(...j))
        .catch((err) =>
          errors.push(`Lever/${name}: ${err instanceof Error ? err.message : String(err)}`)
        )
    ),
  ];

  await Promise.allSettled(tasks);
  return { jobs, errors };
}
