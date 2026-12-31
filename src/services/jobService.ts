import { executeApi } from './apiService';
import type { JobRow, CreateJobDTO, UpdateJobDTO } from '../types';

export const jobService = {
  /**
   * Fetch jobs for current session's workspace via nexeta-api Gateway.
   * Multi-tenant workspace isolation is enforced server-side.
   */
  async getJobs(
    _workspaceId?: string,
    searchKeyword?: string,
    status?: string
  ): Promise<JobRow[]> {
    return await executeApi<JobRow[]>('listJobs', { searchKeyword, status });
  },

  /**
   * Create a new job via nexeta-api Gateway
   */
  async createJob(
    _workspaceId: string,
    data: CreateJobDTO,
    _userId?: string
  ): Promise<JobRow> {
    return await executeApi<JobRow>('createJob', data);
  },

  /**
   * Update an existing job via nexeta-api Gateway
   */
  async updateJob(
    jobId: string,
    data: UpdateJobDTO
  ): Promise<JobRow> {
    return await executeApi<JobRow>('updateJob', {
      jobId,
      ...data,
    });
  },

  /**
   * Delete a job via nexeta-api Gateway
   */
  async deleteJob(jobId: string): Promise<void> {
    await executeApi('deleteJob', { jobId });
  },
};
