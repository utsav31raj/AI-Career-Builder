export interface FetchedJob {
  externalId: string;
  companyName: string;
  jobTitle: string;
  location: string | null;
  employmentType: string | null;
  remoteStatus: "remote" | "hybrid" | "onsite";
  description: string | null;
  applyUrl: string;
  source: "greenhouse" | "lever" | "workday";
  datePosted: Date | null;
}

// ─── Company lists ────────────────────────────────────────────────────────────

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

/**
 * Workday tenants — each company has its own subdomain + site slug.
 * API: POST https://{tenant}.wd{wdNum}.myworkdayjobs.com/wday/cxs/{tenant}/{site}/jobs
 * Body: { "limit": 50, "offset": 0 }
 */
const WORKDAY_COMPANIES: Array<{
  name: string;
  tenant: string;
  wdNum: number;
  site: string;
}> = [
  { name: "Salesforce", tenant: "salesforce", wdNum: 12, site: "External_Career_Site" },
  { name: "Cisco", tenant: "cisco", wdNum: 5, site: "External_Career_Site" },
  { name: "Nvidia", tenant: "nvidia", wdNum: 5, site: "Explore_NVIDIA_Opportunities" },
  { name: "Intuit", tenant: "intuit", wdNum: 9, site: "External_Career_Site" },
  { name: "Adobe", tenant: "adobe", wdNum: 5, site: "External" },
  { name: "ServiceNow", tenant: "servicenow", wdNum: 5, site: "External_Career_Site" },
  { name: "Lyft", tenant: "lyft", wdNum: 1, site: "Lyft" },
  { name: "Uber", tenant: "uber", wdNum: 5, site: "Uber_External_Career_Site" },
  { name: "Palo Alto Networks", tenant: "paloaltonetworks", wdNum: 1, site: "External" },
  { name: "Workday", tenant: "workday", wdNum: 5, site: "External" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function detectRemoteStatus(
  location: string | null,
  extra: string | null = ""
): "remote" | "hybrid" | "onsite" {
  const combined = `${location ?? ""} ${extra ?? ""}`.toLowerCase();
  if (/\bremote\b|anywhere|work from home|\bwfh\b/.test(combined)) return "remote";
  if (/\bhybrid\b/.test(combined)) return "hybrid";
  return "onsite";
}

/**
 * Parse Workday's "Posted X Days Ago" string into a Date.
 * Examples: "Posted Today", "Posted Yesterday", "Posted 5 Days Ago", "Posted 30+ Days Ago"
 */
function parseWorkdayPostedOn(postedOn: string | undefined): Date | null {
  if (!postedOn) return null;
  const s = postedOn.toLowerCase();
  const now = new Date();
  if (s.includes("today")) return now;
  if (s.includes("yesterday")) {
    const d = new Date(now);
    d.setDate(d.getDate() - 1);
    return d;
  }
  // "Posted 30+ Days Ago" — treat the number before "+" or " days"
  const match = s.match(/(\d+)\+?\s+days?\s+ago/);
  if (match) {
    const days = parseInt(match[1], 10);
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    return d;
  }
  return null;
}

// ─── Greenhouse ───────────────────────────────────────────────────────────────

interface GreenhouseJob {
  id: number;
  title: string;
  updated_at: string;
  location: { name: string };
  absolute_url: string;
  content?: string;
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
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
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

// ─── Lever ────────────────────────────────────────────────────────────────────

interface LeverJob {
  id: string;
  text: string;
  createdAt: number;
  categories: { location?: string; commitment?: string; team?: string };
  hostedUrl: string;
  descriptionPlain?: string;
  description?: string;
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
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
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

// ─── Workday ──────────────────────────────────────────────────────────────────

interface WorkdayJobPosting {
  title: string;
  locationsText?: string;
  externalPath?: string;
  postedOn?: string;
  reqId?: string;
  bulletFields?: string[];
  jobFamilyGroup?: string;
  jobFamily?: string;
}

interface WorkdayResponse {
  total: number;
  jobPostings: WorkdayJobPosting[];
}

async function fetchWorkdayJobs(
  tenant: string,
  wdNum: number,
  site: string,
  companyName: string
): Promise<FetchedJob[]> {
  const domain = `${tenant}.wd${wdNum}.myworkdayjobs.com`;
  const apiUrl = `https://${domain}/wday/cxs/${tenant}/${site}/jobs`;

  const response = await fetch(apiUrl, {
    method: "POST",
    signal: AbortSignal.timeout(15000),
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "User-Agent": "CareerHub/1.0",
    },
    body: JSON.stringify({ limit: 50, offset: 0, searchText: "" }),
  });

  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const data = (await response.json()) as WorkdayResponse;
  const postings = data.jobPostings ?? [];

  return postings.map((job) => {
    // Build apply URL from the externalPath
    const applyUrl = job.externalPath
      ? `https://${domain}/en-US/${site}${job.externalPath}`
      : `https://${domain}/en-US/${site}/jobs`;

    // Use reqId as the stable unique ID; fall back to a hash of the path
    const uniqueKey = job.reqId ?? job.externalPath ?? job.title;
    const externalId = `workday_${tenant}_${uniqueKey.replace(/[^a-zA-Z0-9_-]/g, "_")}`;

    return {
      externalId,
      companyName,
      jobTitle: job.title,
      location: job.locationsText ?? null,
      employmentType: null,
      remoteStatus: detectRemoteStatus(job.locationsText ?? null, job.title),
      description: job.bulletFields?.length
        ? `<ul>${job.bulletFields.map((b) => `<li>${b}</li>`).join("")}</ul>`
        : null,
      applyUrl,
      source: "workday" as const,
      datePosted: parseWorkdayPostedOn(job.postedOn),
    };
  });
}

// ─── Main export ──────────────────────────────────────────────────────────────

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
    ...WORKDAY_COMPANIES.map(({ name, tenant, wdNum, site }) =>
      fetchWorkdayJobs(tenant, wdNum, site, name)
        .then((j) => jobs.push(...j))
        .catch((err) =>
          errors.push(`Workday/${name}: ${err instanceof Error ? err.message : String(err)}`)
        )
    ),
  ];

  await Promise.allSettled(tasks);
  return { jobs, errors };
}
