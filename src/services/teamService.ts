import { executeApi } from './apiService';
import type { TeamMemberRow, CreateTeamMemberDTO, UpdateTeamMemberDTO } from '../types';

export const teamService = {
  /**
   * Fetch team members for current session's workspace via nexeta-api Gateway.
   * Multi-tenant workspace isolation is enforced server-side.
   */
  async getTeamMembers(
    _workspaceId?: string,
    searchKeyword?: string
  ): Promise<TeamMemberRow[]> {
    return await executeApi<TeamMemberRow[]>('listTeamMembers', { searchKeyword });
  },

  /**
   * Create a new team member via nexeta-api Gateway
   */
  async createTeamMember(
    _workspaceId: string,
    data: CreateTeamMemberDTO,
    _userId?: string
  ): Promise<TeamMemberRow> {
    return await executeApi<TeamMemberRow>('createTeamMember', data);
  },

  /**
   * Update an existing team member via nexeta-api Gateway
   */
  async updateTeamMember(
    memberId: string,
    data: UpdateTeamMemberDTO
  ): Promise<TeamMemberRow> {
    return await executeApi<TeamMemberRow>('updateTeamMember', {
      memberId,
      ...data,
    });
  },

  /**
   * Delete a team member via nexeta-api Gateway
   */
  async deleteTeamMember(memberId: string): Promise<void> {
    await executeApi('deleteTeamMember', { memberId });
  },
};
