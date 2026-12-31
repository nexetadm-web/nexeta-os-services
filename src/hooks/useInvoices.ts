import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { invoiceService } from '../services/invoiceService';
import type { InvoiceDocument, CreateInvoiceDTO, UpdateInvoiceDTO } from '../types';

export function useInvoices() {
  const { workspace, user } = useAuth();
  const [invoices, setInvoices] = useState<InvoiceDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const workspaceId = workspace?.$id;

  const fetchInvoices = useCallback(
    async (search?: string, status?: string) => {
      if (!workspaceId) {
        setInvoices([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const activeSearch = search !== undefined ? search : searchQuery;
      const activeStatus = status !== undefined ? status : statusFilter;

      try {
        const data = await invoiceService.getInvoices(
          workspaceId,
          activeSearch,
          activeStatus === 'all' ? undefined : activeStatus
        );
        setInvoices(data);
      } catch (err: any) {
        const msg = err?.message || 'Failed to load invoices from Appwrite database.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [workspaceId, searchQuery, statusFilter]
  );

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  // Synchronize immediately when payments are recorded, edited, or deleted anywhere in the app
  useEffect(() => {
    const handlePaymentUpdated = () => {
      fetchInvoices();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('nexeta:payment-updated', handlePaymentUpdated);
      return () => {
        window.removeEventListener('nexeta:payment-updated', handlePaymentUpdated);
      };
    }
  }, [fetchInvoices]);

  const addInvoice = async (dto: CreateInvoiceDTO): Promise<InvoiceDocument> => {
    if (!workspaceId || !user) {
      throw new Error('Workspace or User context missing.');
    }
    try {
      setError(null);
      const newInvoice = await invoiceService.createInvoice(workspaceId, dto, user.$id);
      setInvoices((prev) => [newInvoice, ...prev]);
      return newInvoice;
    } catch (err: any) {
      const msg = err?.message || 'Failed to create invoice.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const updateInvoice = async (
    invoiceId: string,
    dto: UpdateInvoiceDTO
  ): Promise<InvoiceDocument> => {
    try {
      setError(null);
      const updated = await invoiceService.updateInvoice(invoiceId, dto);
      setInvoices((prev) => prev.map((inv) => (inv.$id === invoiceId ? updated : inv)));
      return updated;
    } catch (err: any) {
      const msg = err?.message || 'Failed to update invoice.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const deleteInvoice = async (invoiceId: string): Promise<void> => {
    try {
      setError(null);
      await invoiceService.deleteInvoice(invoiceId);
      setInvoices((prev) => prev.filter((inv) => inv.$id !== invoiceId));
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete invoice.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchInvoices(query, statusFilter);
  };

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    fetchInvoices(searchQuery, status);
  };

  // Calculate total outstanding balance across all unpaid invoices
  const totalOutstanding = invoices.reduce((acc, inv) => {
    if (inv.status !== 'paid' && inv.status !== 'void') {
      const paid = inv.paid_amount !== undefined ? inv.paid_amount : (inv.amount_paid !== undefined ? inv.amount_paid : 0);
      const bal = Math.max(0, Math.round(((inv.total || 0) - paid) * 100) / 100);
      return acc + (bal > 0 ? bal : 0);
    }
    return acc;
  }, 0);

  return {
    invoices,
    loading,
    error,
    searchQuery,
    setSearchQuery: handleSearch,
    statusFilter,
    setStatusFilter: handleStatusFilter,
    refetch: fetchInvoices,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    invoiceCount: invoices.length,
    totalOutstanding,
  };
}
