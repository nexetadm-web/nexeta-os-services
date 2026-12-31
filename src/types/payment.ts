import type { Models } from 'appwrite';

export type PaymentMethod =
  | 'cash'
  | 'credit_card'
  | 'debit_card'
  | 'bank_transfer'
  | 'check'
  | 'other';

export interface PaymentRow extends Models.Row {
  payment_number?: string;
  invoice_id: string;
  invoice_number?: string;
  customer_id?: string;
  customer_name?: string;
  amount: number;
  payment_method: PaymentMethod;
  method?: PaymentMethod;
  payment_date: string;
  reference?: string;
  notes?: string;
  workspace_id: string;
  created_at: string;
}

export type PaymentDocument = PaymentRow;

export interface CreatePaymentDTO {
  invoice_id: string;
  customer_id?: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_date?: string;
  reference?: string;
  notes?: string;
}

export interface UpdatePaymentDTO {
  amount?: number;
  payment_method?: PaymentMethod;
  payment_date?: string;
  reference?: string;
  notes?: string;
}
