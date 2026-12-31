import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { jobService } from '../services/jobService';
import type { JobDocument, CreateJobDTO, UpdateJobDTO } from '../types';

export function useJobs() {
  const { workspace, user } = useAuth();
  const [jobs, setJobs] = useState<JobDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const workspaceId = workspace?.$id;

  const fetchJobs = useCallback(
    async (search?: string, status?: string) => {
      if (!workspaceId) {
        setJobs([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const activeSearch = search !== undefined ? search : searchQuery;
      const activeStatus = status !== undefined ? status : statusFilter;

      try {
        const data = await jobService.getJobs(
          workspaceId,
          activeSearch,
          activeStatus === 'all' ? undefined : activeStatus
        );
        setJobs(data);
      } catch (err: any) {
        const msg = err?.message || 'Failed to load jobs from Appwrite database.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [workspaceId, searchQuery, statusFilter]
  );

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const addJob = async (dto: CreateJobDTO): Promise<JobDocument> => {
    if (!workspaceId || !user) {
      throw new Error('Workspace or User context missing.');
    }
    try {
      setError(null);
      const newJob = await jobService.createJob(workspaceId, dto, user.$id);
      setJobs((prev) => [newJob, ...prev]);
      return newJob;
    } catch (err: any) {
      const msg = err?.message || 'Failed to create job.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const updateJob = async (
    jobId: string,
    dto: UpdateJobDTO
  ): Promise<JobDocument> => {
    try {
      setError(null);
      const updated = await jobService.updateJob(jobId, dto);
      setJobs((prev) => prev.map((j) => (j.$id === jobId ? updated : j)));
      return updated;
    } catch (err: any) {
      const msg = err?.message || 'Failed to update job.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const deleteJob = async (jobId: string): Promise<void> => {
    try {
      setError(null);
      await jobService.deleteJob(jobId);
      setJobs((prev) => prev.filter((j) => j.$id !== jobId));
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete job.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchJobs(query, statusFilter);
  };

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    fetchJobs(searchQuery, status);
  };

  return {
    jobs,
    loading,
    error,
    searchQuery,
    setSearchQuery: handleSearch,
    statusFilter,
    setStatusFilter: handleStatusFilter,
    refetch: fetchJobs,
    addJob,
    updateJob,
    deleteJob,
    jobCount: jobs.length,
  };
}
