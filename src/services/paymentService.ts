import { executeApi } from './apiService';
import type { PaymentRow, CreatePaymentDTO, UpdatePaymentDTO } from '../types';

export const paymentService = {
  /**
   * Fetch payments for current session's workspace via nexeta-api Gateway.
   * Multi-tenant workspace isolation is enforced server-side.
   */
  async getPayments(
    _workspaceId?: string,
    searchKeyword?: string
  ): Promise<PaymentRow[]> {
    return await executeApi<PaymentRow[]>('listPayments', { searchKeyword });
  },

  /**
   * Record a payment and update the linked invoice balance server-side
   */
  async createPayment(
    _workspaceId: string,
    data: CreatePaymentDTO,
    _userId?: string
  ): Promise<PaymentRow> {
    const res = await executeApi<PaymentRow>('createPayment', data);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nexeta:payment-updated', { detail: { action: 'create', invoiceId: data.invoice_id } }));
    }
    return res;
  },

  /**
   * Update a payment record via nexeta-api Gateway
   */
  async updatePayment(
    paymentId: string,
    data: UpdatePaymentDTO
  ): Promise<PaymentRow> {
    const res = await executeApi<PaymentRow>('updatePayment', {
      paymentId,
      ...data,
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nexeta:payment-updated', { detail: { action: 'update', paymentId } }));
    }
    return res;
  },

  /**
   * Delete a payment record and reverse its balance on the linked invoice
   */
  async deletePayment(paymentId: string): Promise<void> {
    await executeApi('deletePayment', { paymentId });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nexeta:payment-updated', { detail: { action: 'delete', paymentId } }));
    }
  },
};
