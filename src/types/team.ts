import type { Models } from 'appwrite';

export interface TeamMemberRow extends Models.Row {
  name: string;
  role: string;
  phone?: string;
  email?: string;
  active: boolean;
  workspace_id: string;
  created_at: string;
}

export type TeamMemberDocument = TeamMemberRow;

export interface CreateTeamMemberDTO {
  name: string;
  role: string;
  phone?: string;
  email?: string;
  active?: boolean;
}

export interface UpdateTeamMemberDTO {
  name?: string;
  role?: string;
  phone?: string;
  email?: string;
  active?: boolean;
}
