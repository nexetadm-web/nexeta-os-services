import { executeApi } from './apiService';
import type { CustomerRow, LeadRow, JobRow, QuoteRow, InvoiceRow } from '../types';

export interface GlobalSearchResults {
  customers: CustomerRow[];
  leads: LeadRow[];
  jobs: JobRow[];
  quotes: QuoteRow[];
  invoices: InvoiceRow[];
}

export const searchService = {
  /**
   * Search across all tenant records (customers, leads, jobs, quotes, invoices)
   */
  async globalSearch(query: string): Promise<GlobalSearchResults> {
    if (!query || !query.trim()) {
      return { customers: [], leads: [], jobs: [], quotes: [], invoices: [] };
    }
    return await executeApi<GlobalSearchResults>('globalSearch', { query: query.trim() });
  },
};
