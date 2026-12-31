import { executeApi } from './apiService';
import type { CreateWorkspaceDTO, UpdateWorkspaceDTO, WorkspaceRow } from '../types';

export const workspaceService = {
  /**
   * Create a new tenant workspace row via nexeta-api Function Gateway
   */
  async createWorkspace(
    data: CreateWorkspaceDTO,
    _ownerId?: string
  ): Promise<WorkspaceRow> {
    return await executeApi<WorkspaceRow>('createWorkspace', data);
  },

  /**
   * Update the authenticated user's workspace settings via nexeta-api Function Gateway
   */
  async updateWorkspace(
    data: UpdateWorkspaceDTO
  ): Promise<WorkspaceRow> {
    return await executeApi<WorkspaceRow>('updateWorkspace', data);
  },

  /**
   * Fetch user's primary/active workspace via nexeta-api Function Gateway
   * Server validates user session and returns their authorized workspace.
   */
  async getUserWorkspaces(_ownerId?: string): Promise<WorkspaceRow[]> {
    try {
      const workspace = await executeApi<WorkspaceRow | null>('getMyWorkspace');
      return workspace ? [workspace] : [];
    } catch (error) {
      console.warn('Workspace fetch warning:', error);
      return [];
    }
  },

  /**
   * Get the primary workspace row for the current authenticated session
   */
  async getPrimaryWorkspace(_ownerId?: string): Promise<WorkspaceRow | null> {
    try {
      return await executeApi<WorkspaceRow | null>('getMyWorkspace');
    } catch (error) {
      console.warn('Primary workspace fetch warning:', error);
      return null;
    }
  },
};
