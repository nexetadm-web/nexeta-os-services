import type { Models } from 'appwrite';

export type BusinessType =
  | 'Cleaning'
  | 'HVAC'
  | 'Plumbing'
  | 'Electrical'
  | 'Repair'
  | 'Maintenance'
  | 'Construction'
  | 'Consulting'
  | 'Other';

export const BUSINESS_TYPES: BusinessType[] = [
  'Cleaning',
  'HVAC',
  'Plumbing',
  'Electrical',
  'Repair',
  'Maintenance',
  'Construction',
  'Consulting',
  'Other',
];

export interface WorkspaceRow extends Models.Row {
  name: string;
  business_type: BusinessType;
  country: string;
  phone: string;
  email: string;
  owner_id: string;
  created_at: string;
}

// Alias for transition compatibility
export type WorkspaceDocument = WorkspaceRow;

export interface CreateWorkspaceDTO {
  name: string;
  business_type: BusinessType;
  country: string;
  phone: string;
  email: string;
}

export interface UpdateWorkspaceDTO {
  name?: string;
  business_type?: BusinessType;
  country?: string;
  phone?: string;
  email?: string;
}
