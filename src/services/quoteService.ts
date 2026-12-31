import { executeApi } from './apiService';
import type { QuoteRow, CreateQuoteDTO, UpdateQuoteDTO, InvoiceRow } from '../types';

export const quoteService = {
  /**
   * Fetch quotes for current session's workspace via nexeta-api Gateway.
   * Multi-tenant workspace isolation is enforced server-side.
   */
  async getQuotes(
    _workspaceId?: string,
    searchKeyword?: string,
    status?: string
  ): Promise<QuoteRow[]> {
    return await executeApi<QuoteRow[]>('listQuotes', { searchKeyword, status });
  },

  /**
   * Create a new quote with line items via nexeta-api Gateway
   */
  async createQuote(
    _workspaceId: string,
    data: CreateQuoteDTO,
    _userId?: string
  ): Promise<QuoteRow> {
    return await executeApi<QuoteRow>('createQuote', data);
  },

  /**
   * Update an existing quote via nexeta-api Gateway
   */
  async updateQuote(
    quoteId: string,
    data: UpdateQuoteDTO
  ): Promise<QuoteRow> {
    return await executeApi<QuoteRow>('updateQuote', {
      quoteId,
      ...data,
    });
  },

  /**
   * Convert an approved quote into an invoice via nexeta-api Gateway
   */
  async convertToInvoice(quoteId: string): Promise<InvoiceRow> {
    return await executeApi<InvoiceRow>('convertQuoteToInvoice', { quoteId });
  },

  /**
   * Delete a quote via nexeta-api Gateway
   */
  async deleteQuote(quoteId: string): Promise<void> {
    await executeApi('deleteQuote', { quoteId });
  },
};
