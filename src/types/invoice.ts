import type { Models } from 'appwrite';
import type { InvoiceLineItem } from './quote';

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'partial' | 'overdue' | 'void';

export interface InvoiceRow extends Models.Row {
  invoice_number: string;
  customer_id: string;
  customer_name: string;
  job_id?: string;
  quote_id?: string;
  line_items: string; // JSON string of InvoiceLineItem[]
  subtotal: number;
  tax?: number;
  total: number;
  paid_amount: number;
  amount_paid?: number;
  balance: number;
  due_date?: string;
  status: InvoiceStatus;
  notes?: string;
  workspace_id: string;
  created_at: string;
}

export type InvoiceDocument = InvoiceRow;

export interface CreateInvoiceDTO {
  customer_id: string;
  customer_name?: string;
  job_id?: string;
  quote_id?: string;
  line_items: InvoiceLineItem[];
  tax?: number;
  due_date?: string;
  notes?: string;
  status?: InvoiceStatus;
}

export interface UpdateInvoiceDTO {
  customer_id?: string;
  customer_name?: string;
  job_id?: string;
  line_items?: InvoiceLineItem[];
  tax?: number;
  due_date?: string;
  notes?: string;
  status?: InvoiceStatus;
}
