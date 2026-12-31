import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { leadService } from '../services/leadService';
import type { LeadDocument, CreateLeadDTO, UpdateLeadDTO } from '../types';

export function useLeads() {
  const { workspace, user } = useAuth();
  const [leads, setLeads] = useState<LeadDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const workspaceId = workspace?.$id;

  const fetchLeads = useCallback(
    async (search?: string, status?: string) => {
      if (!workspaceId) {
        setLeads([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const activeSearch = search !== undefined ? search : searchQuery;
      const activeStatus = status !== undefined ? status : statusFilter;

      try {
        const data = await leadService.getLeads(
          workspaceId,
          activeSearch,
          activeStatus === 'all' ? undefined : activeStatus
        );
        setLeads(data);
      } catch (err: any) {
        const msg = err?.message || 'Failed to load leads from Appwrite database.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [workspaceId, searchQuery, statusFilter]
  );

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const addLead = async (dto: CreateLeadDTO): Promise<LeadDocument> => {
    if (!workspaceId || !user) {
      throw new Error('Workspace or User context missing.');
    }
    try {
      setError(null);
      const newLead = await leadService.createLead(workspaceId, dto, user.$id);
      setLeads((prev) => [newLead, ...prev]);
      return newLead;
    } catch (err: any) {
      const msg = err?.message || 'Failed to create lead.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const updateLead = async (
    leadId: string,
    dto: UpdateLeadDTO
  ): Promise<LeadDocument> => {
    try {
      setError(null);
      const updated = await leadService.updateLead(leadId, dto);
      setLeads((prev) => prev.map((l) => (l.$id === leadId ? updated : l)));
      return updated;
    } catch (err: any) {
      const msg = err?.message || 'Failed to update lead.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const deleteLead = async (leadId: string): Promise<void> => {
    try {
      setError(null);
      await leadService.deleteLead(leadId);
      setLeads((prev) => prev.filter((l) => l.$id !== leadId));
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete lead.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchLeads(query, statusFilter);
  };

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    fetchLeads(searchQuery, status);
  };

  return {
    leads,
    loading,
    error,
    searchQuery,
    setSearchQuery: handleSearch,
    statusFilter,
    setStatusFilter: handleStatusFilter,
    refetch: fetchLeads,
    addLead,
    updateLead,
    deleteLead,
    leadCount: leads.length,
  };
}
