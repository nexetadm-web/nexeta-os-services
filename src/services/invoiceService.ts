import { executeApi } from './apiService';
import type { InvoiceRow, CreateInvoiceDTO, UpdateInvoiceDTO } from '../types';

export const invoiceService = {
  /**
   * Fetch invoices for current session's workspace via nexeta-api Gateway.
   * Multi-tenant workspace isolation is enforced server-side.
   */
  async getInvoices(
    _workspaceId?: string,
    searchKeyword?: string,
    status?: string
  ): Promise<InvoiceRow[]> {
    return await executeApi<InvoiceRow[]>('listInvoices', { searchKeyword, status });
  },

  /**
   * Fetch a single invoice with authoritative payments reconciliation
   */
  async getInvoice(invoiceId: string): Promise<InvoiceRow> {
    return await executeApi<InvoiceRow>('getInvoice', { invoiceId });
  },

  /**
   * Create a new invoice via nexeta-api Gateway
   */
  async createInvoice(
    _workspaceId: string,
    data: CreateInvoiceDTO,
    _userId?: string
  ): Promise<InvoiceRow> {
    return await executeApi<InvoiceRow>('createInvoice', data);
  },

  /**
   * Update an invoice via nexeta-api Gateway
   */
  async updateInvoice(
    invoiceId: string,
    data: UpdateInvoiceDTO
  ): Promise<InvoiceRow> {
    return await executeApi<InvoiceRow>('updateInvoice', {
      invoiceId,
      ...data,
    });
  },

  /**
   * Delete an invoice via nexeta-api Gateway
   */
  async deleteInvoice(invoiceId: string): Promise<void> {
    await executeApi('deleteInvoice', { invoiceId });
  },
};
