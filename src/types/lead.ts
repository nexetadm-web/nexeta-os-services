import type { Models } from 'appwrite';

export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'estimate_sent'
  | 'won'
  | 'lost';

export type LeadSource =
  | 'phone'
  | 'website'
  | 'referral'
  | 'google'
  | 'walk-in';

export type LeadPriority =
  | 'low'
  | 'medium'
  | 'high'
  | 'urgent';

export interface LeadRow extends Models.Row {
  title: string;
  customer_name: string;
  phone?: string;
  email?: string;
  address?: string;
  status: LeadStatus;
  estimated_value?: number;
  source?: LeadSource;
  priority: LeadPriority;
  notes?: string;
  workspace_id: string;
  created_at: string;
}

// Alias for transition compatibility
export type LeadDocument = LeadRow;

export interface CreateLeadDTO {
  title: string;
  customer_name: string;
  phone?: string;
  email?: string;
  address?: string;
  status?: LeadStatus;
  estimated_value?: number;
  source?: LeadSource;
  priority?: LeadPriority;
  notes?: string;
}

export interface UpdateLeadDTO {
  title?: string;
  customer_name?: string;
  phone?: string;
  email?: string;
  address?: string;
  status?: LeadStatus;
  estimated_value?: number;
  source?: LeadSource;
  priority?: LeadPriority;
  notes?: string;
}
