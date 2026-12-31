import { executeApi } from './apiService';
import type { LeadRow, CreateLeadDTO, UpdateLeadDTO } from '../types';

export const leadService = {
  /**
   * Fetch lead rows for current session's workspace via nexeta-api Gateway.
   * Multi-tenant workspace isolation is enforced server-side.
   */
  async getLeads(
    _workspaceId?: string,
    searchKeyword?: string,
    status?: string
  ): Promise<LeadRow[]> {
    return await executeApi<LeadRow[]>('listLeads', { searchKeyword, status });
  },

  /**
   * Create a new lead row via nexeta-api Gateway
   */
  async createLead(
    _workspaceId: string,
    data: CreateLeadDTO,
    _userId?: string
  ): Promise<LeadRow> {
    return await executeApi<LeadRow>('createLead', data);
  },

  /**
   * Update an existing lead row via nexeta-api Gateway
   */
  async updateLead(
    leadId: string,
    data: UpdateLeadDTO
  ): Promise<LeadRow> {
    return await executeApi<LeadRow>('updateLead', {
      leadId,
      ...data,
    });
  },

  /**
   * Delete a lead row via nexeta-api Gateway
   */
  async deleteLead(leadId: string): Promise<void> {
    await executeApi('deleteLead', { leadId });
  },

  /**
   * Convert an existing lead into a registered customer record via nexeta-api Gateway
   */
  async convertToCustomer(leadId: string): Promise<{ customer: any; lead: LeadRow }> {
    return await executeApi('convertLeadToCustomer', { leadId });
  },
};
