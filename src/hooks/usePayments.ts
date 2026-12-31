import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { paymentService } from '../services/paymentService';
import type { PaymentDocument, CreatePaymentDTO, UpdatePaymentDTO } from '../types';

export function usePayments() {
  const { workspace, user } = useAuth();
  const [payments, setPayments] = useState<PaymentDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const workspaceId = workspace?.$id;

  const fetchPayments = useCallback(
    async (search?: string) => {
      if (!workspaceId) {
        setPayments([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = await paymentService.getPayments(workspaceId, search ?? searchQuery);
        setPayments(data);
      } catch (err: any) {
        const msg = err?.message || 'Failed to load payments from Appwrite database.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [workspaceId, searchQuery]
  );

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    const handleUpdate = () => {
      fetchPayments();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('nexeta:payment-updated', handleUpdate);
      return () => {
        window.removeEventListener('nexeta:payment-updated', handleUpdate);
      };
    }
  }, [fetchPayments]);

  const addPayment = async (dto: CreatePaymentDTO): Promise<PaymentDocument> => {
    if (!workspaceId || !user) {
      throw new Error('Workspace or User context missing.');
    }
    try {
      setError(null);
      const newPayment = await paymentService.createPayment(workspaceId, dto, user.$id);
      setPayments((prev) => [newPayment, ...prev]);
      return newPayment;
    } catch (err: any) {
      const msg = err?.message || 'Failed to record payment.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const updatePayment = async (
    paymentId: string,
    dto: UpdatePaymentDTO
  ): Promise<PaymentDocument> => {
    try {
      setError(null);
      const updated = await paymentService.updatePayment(paymentId, dto);
      setPayments((prev) => prev.map((p) => (p.$id === paymentId ? updated : p)));
      return updated;
    } catch (err: any) {
      const msg = err?.message || 'Failed to update payment.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const deletePayment = async (paymentId: string): Promise<void> => {
    try {
      setError(null);
      await paymentService.deletePayment(paymentId);
      setPayments((prev) => prev.filter((p) => p.$id !== paymentId));
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete payment.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchPayments(query);
  };

  const totalCollected = payments.reduce((acc, p) => acc + (p.amount || 0), 0);

  return {
    payments,
    loading,
    error,
    searchQuery,
    setSearchQuery: handleSearch,
    refetch: fetchPayments,
    addPayment,
    updatePayment,
    deletePayment,
    paymentCount: payments.length,
    totalCollected,
  };
}
