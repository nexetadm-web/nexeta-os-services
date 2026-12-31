import type { Models } from 'appwrite';

export type QuoteStatus = 'draft' | 'sent' | 'approved' | 'rejected' | 'converted';

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface QuoteRow extends Models.Row {
  quote_number: string;
  customer_id: string;
  customer_name: string;
  job_id?: string;
  line_items: string; // JSON string of InvoiceLineItem[]
  subtotal: number;
  tax?: number;
  total: number;
  status: QuoteStatus;
  valid_until?: string;
  notes?: string;
  workspace_id: string;
  created_at: string;
}

export type QuoteDocument = QuoteRow;

export interface CreateQuoteDTO {
  customer_id: string;
  customer_name?: string;
  job_id?: string;
  line_items: InvoiceLineItem[];
  tax?: number;
  valid_until?: string;
  notes?: string;
  status?: QuoteStatus;
}

export interface UpdateQuoteDTO {
  customer_id?: string;
  customer_name?: string;
  job_id?: string;
  line_items?: InvoiceLineItem[];
  tax?: number;
  valid_until?: string;
  notes?: string;
  status?: QuoteStatus;
}
