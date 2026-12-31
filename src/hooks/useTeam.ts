import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { teamService } from '../services/teamService';
import type { TeamMemberDocument, CreateTeamMemberDTO, UpdateTeamMemberDTO } from '../types';

export function useTeam() {
  const { workspace, user } = useAuth();
  const [teamMembers, setTeamMembers] = useState<TeamMemberDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const workspaceId = workspace?.$id;

  const fetchTeamMembers = useCallback(
    async (search?: string) => {
      if (!workspaceId) {
        setTeamMembers([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = await teamService.getTeamMembers(workspaceId, search ?? searchQuery);
        setTeamMembers(data);
      } catch (err: any) {
        const msg = err?.message || 'Failed to load team members from Appwrite database.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [workspaceId, searchQuery]
  );

  useEffect(() => {
    fetchTeamMembers();
  }, [fetchTeamMembers]);

  const addTeamMember = async (dto: CreateTeamMemberDTO): Promise<TeamMemberDocument> => {
    if (!workspaceId || !user) {
      throw new Error('Workspace or User context missing.');
    }
    try {
      setError(null);
      const newMember = await teamService.createTeamMember(workspaceId, dto, user.$id);
      setTeamMembers((prev) => [newMember, ...prev]);
      return newMember;
    } catch (err: any) {
      const msg = err?.message || 'Failed to create team member.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const updateTeamMember = async (
    memberId: string,
    dto: UpdateTeamMemberDTO
  ): Promise<TeamMemberDocument> => {
    try {
      setError(null);
      const updated = await teamService.updateTeamMember(memberId, dto);
      setTeamMembers((prev) => prev.map((m) => (m.$id === memberId ? updated : m)));
      return updated;
    } catch (err: any) {
      const msg = err?.message || 'Failed to update team member.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const deleteTeamMember = async (memberId: string): Promise<void> => {
    try {
      setError(null);
      await teamService.deleteTeamMember(memberId);
      setTeamMembers((prev) => prev.filter((m) => m.$id !== memberId));
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete team member.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchTeamMembers(query);
  };

  return {
    teamMembers,
    loading,
    error,
    searchQuery,
    setSearchQuery: handleSearch,
    refetch: fetchTeamMembers,
    addTeamMember,
    updateTeamMember,
    deleteTeamMember,
    teamCount: teamMembers.length,
  };
}
