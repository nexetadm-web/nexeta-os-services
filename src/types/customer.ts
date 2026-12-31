import type { Models } from 'appwrite';

export interface CustomerRow extends Models.Row {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  workspace_id: string;
  created_at: string;
}

// Alias for transition compatibility
export type CustomerDocument = CustomerRow;

export interface CreateCustomerDTO {
  name: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
}

export interface UpdateCustomerDTO {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
}
