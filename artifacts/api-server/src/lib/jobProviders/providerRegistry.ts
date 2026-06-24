import type { JobProvider, ProviderRegistry } from "./types";
import { LinkedInProvider } from "./linkedinProvider";
import { IndeedProvider } from "./indeedProvider";
import { NaukriProvider } from "./naukriProvider";
import { InternshalaProvider } from "./internshalaProvider";
import { WellfoundProvider } from "./wellfoundProvider";
import { UnstopProvider } from "./unstopProvider";
import { GlassdoorProvider } from "./glassdoorProvider";
import { FounditProvider } from "./founditProvider";
import { CutshortProvider } from "./cutshortProvider";
import { HiristProvider } from "./hiristProvider";
import { YCProvider } from "./ycProvider";
import type { JobSource } from "@workspace/db";

class ProviderRegistryImpl implements ProviderRegistry {
  private providers: Map<JobSource, JobProvider> = new Map();

  constructor() {
    this.registerProvider(new LinkedInProvider());
    this.registerProvider(new IndeedProvider());
    this.registerProvider(new NaukriProvider());
    this.registerProvider(new InternshalaProvider());
    this.registerProvider(new WellfoundProvider());
    this.registerProvider(new UnstopProvider());
    this.registerProvider(new GlassdoorProvider());
    this.registerProvider(new FounditProvider());
    this.registerProvider(new CutshortProvider());
    this.registerProvider(new HiristProvider());
    this.registerProvider(new YCProvider());
  }

  registerProvider(provider: JobProvider): void {
    this.providers.set(provider.getSourceName(), provider);
  }

  getProvider(source: JobSource): JobProvider | undefined {
    return this.providers.get(source);
  }

  getAllProviders(): JobProvider[] {
    return Array.from(this.providers.values());
  }

  getEnabledProviders(): JobProvider[] {
    return this.getAllProviders();
  }

  getProviderNames(): JobSource[] {
    return Array.from(this.providers.keys());
  }
}

export const providerRegistry = new ProviderRegistryImpl();
