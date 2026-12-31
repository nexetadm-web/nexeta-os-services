import { executeApi } from './apiService';
import type { CustomerRow, CreateCustomerDTO, UpdateCustomerDTO } from '../types';

export const customerService = {
  /**
   * Fetch customer rows for current session's workspace via nexeta-api Gateway.
   * Multi-tenant workspace isolation is enforced server-side.
   */
  async getCustomers(
    _workspaceId?: string,
    searchKeyword?: string
  ): Promise<CustomerRow[]> {
    return await executeApi<CustomerRow[]>('listCustomers', { searchKeyword });
  },

  /**
   * Create a new customer row via nexeta-api Gateway
   */
  async createCustomer(
    _workspaceId: string,
    data: CreateCustomerDTO,
    _userId?: string
  ): Promise<CustomerRow> {
    return await executeApi<CustomerRow>('createCustomer', data);
  },

  /**
   * Update an existing customer row via nexeta-api Gateway
   */
  async updateCustomer(
    customerId: string,
    data: UpdateCustomerDTO
  ): Promise<CustomerRow> {
    return await executeApi<CustomerRow>('updateCustomer', {
      customerId,
      ...data,
    });
  },

  /**
   * Delete a customer row via nexeta-api Gateway
   */
  async deleteCustomer(customerId: string): Promise<void> {
    await executeApi('deleteCustomer', { customerId });
  },

  /**
   * Fetch linked jobs, quotes, and invoices for a specific customer
   */
  async getCustomerActivity(customerId: string): Promise<{ jobs: any[]; quotes: any[]; invoices: any[] }> {
    return await executeApi('getCustomerActivity', { customerId });
  },
};
