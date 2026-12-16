import type { PortfolioProfile } from '@resume-to-portfolio/shared';
import crypto from 'node:crypto';

export interface StoredPortfolio {
  id: string;
  profile: PortfolioProfile;
  html: string;
  createdAt: number;
}

/**
 * Bounded in-memory LRU store for generated portfolios. Keeps the setup
 * database-free while still supporting standalone view & HTML downloads.
 */
class PortfolioStore {
  private readonly items = new Map<string, StoredPortfolio>();
  private readonly maxEntries = 100;

  save(profile: PortfolioProfile, html: string): StoredPortfolio {
    const id = crypto.randomBytes(6).toString('hex');
    const record: StoredPortfolio = {
      id,
      profile,
      html,
      createdAt: Date.now(),
    };

    if (this.items.size >= this.maxEntries) {
      const oldestKey = this.items.keys().next().value;
      if (oldestKey) {
        this.items.delete(oldestKey);
      }
    }

    this.items.set(id, record);
    return record;
  }

  get(id: string): StoredPortfolio | undefined {
    const entry = this.items.get(id);
    if (!entry) return undefined;
    // Refresh recency in insertion-ordered Map
    this.items.delete(id);
    this.items.set(id, entry);
    return entry;
  }

  count(): number {
    return this.items.size;
  }

  clear(): void {
    this.items.clear();
  }
}

export const portfolioStore = new PortfolioStore();
