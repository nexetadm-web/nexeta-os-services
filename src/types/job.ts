import type { Models } from 'appwrite';

export type JobStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type JobPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface JobRow extends Models.Row {
  title: string;
  customer_id: string;
  customer_name: string;
  service_id?: string;
  service_name?: string;
  assigned_to?: string;
  assigned_name?: string;
  scheduled_at: string; // ISO string
  status: JobStatus;
  priority?: JobPriority;
  address?: string;
  notes?: string;
  total_amount?: number;
  workspace_id: string;
  created_at: string;
}

export type JobDocument = JobRow;

export interface CreateJobDTO {
  title: string;
  customer_id: string;
  customer_name?: string;
  service_id?: string;
  service_name?: string;
  assigned_to?: string;
  assigned_name?: string;
  scheduled_at: string;
  status?: JobStatus;
  priority?: JobPriority;
  address?: string;
  notes?: string;
  total_amount?: number;
}

export interface UpdateJobDTO {
  title?: string;
  customer_id?: string;
  customer_name?: string;
  service_id?: string;
  service_name?: string;
  assigned_to?: string;
  assigned_name?: string;
  scheduled_at?: string;
  status?: JobStatus;
  priority?: JobPriority;
  address?: string;
  notes?: string;
  total_amount?: number;
}
