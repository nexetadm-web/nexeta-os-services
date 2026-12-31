import type { Models } from 'appwrite';

export interface ServiceRow extends Models.Row {
  name: string;
  description?: string;
  price: number;
  duration?: number; // duration in minutes
  active: boolean;
  workspace_id: string;
  created_at: string;
}

export type ServiceDocument = ServiceRow;

export interface CreateServiceDTO {
  name: string;
  description?: string;
  price: number;
  duration?: number;
  active?: boolean;
}

export interface UpdateServiceDTO {
  name?: string;
  description?: string;
  price?: number;
  duration?: number;
  active?: boolean;
}
