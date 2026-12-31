import { executeApi } from './apiService';
import type { ServiceRow, CreateServiceDTO, UpdateServiceDTO } from '../types';

export const serviceService = {
  /**
   * Fetch services for current session's workspace via nexeta-api Gateway.
   * Multi-tenant workspace isolation is enforced server-side.
   */
  async getServices(
    _workspaceId?: string,
    searchKeyword?: string
  ): Promise<ServiceRow[]> {
    return await executeApi<ServiceRow[]>('listServices', { searchKeyword });
  },

  /**
   * Create a new service catalog entry via nexeta-api Gateway
   */
  async createService(
    _workspaceId: string,
    data: CreateServiceDTO,
    _userId?: string
  ): Promise<ServiceRow> {
    return await executeApi<ServiceRow>('createService', data);
  },

  /**
   * Update an existing service catalog entry via nexeta-api Gateway
   */
  async updateService(
    serviceId: string,
    data: UpdateServiceDTO
  ): Promise<ServiceRow> {
    return await executeApi<ServiceRow>('updateService', {
      serviceId,
      ...data,
    });
  },

  /**
   * Delete a service entry via nexeta-api Gateway
   */
  async deleteService(serviceId: string): Promise<void> {
    await executeApi('deleteService', { serviceId });
  },
};
