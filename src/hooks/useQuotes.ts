import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { quoteService } from '../services/quoteService';
import type { QuoteDocument, CreateQuoteDTO, UpdateQuoteDTO } from '../types';

export function useQuotes() {
  const { workspace, user } = useAuth();
  const [quotes, setQuotes] = useState<QuoteDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const workspaceId = workspace?.$id;

  const fetchQuotes = useCallback(
    async (search?: string, status?: string) => {
      if (!workspaceId) {
        setQuotes([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const activeSearch = search !== undefined ? search : searchQuery;
      const activeStatus = status !== undefined ? status : statusFilter;

      try {
        const data = await quoteService.getQuotes(
          workspaceId,
          activeSearch,
          activeStatus === 'all' ? undefined : activeStatus
        );
        setQuotes(data);
      } catch (err: any) {
        const msg = err?.message || 'Failed to load quotes from Appwrite database.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [workspaceId, searchQuery, statusFilter]
  );

  useEffect(() => {
    fetchQuotes();
  }, [fetchQuotes]);

  const addQuote = async (dto: CreateQuoteDTO): Promise<QuoteDocument> => {
    if (!workspaceId || !user) {
      throw new Error('Workspace or User context missing.');
    }
    try {
      setError(null);
      const newQuote = await quoteService.createQuote(workspaceId, dto, user.$id);
      setQuotes((prev) => [newQuote, ...prev]);
      return newQuote;
    } catch (err: any) {
      const msg = err?.message || 'Failed to create quote.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const updateQuote = async (
    quoteId: string,
    dto: UpdateQuoteDTO
  ): Promise<QuoteDocument> => {
    try {
      setError(null);
      const updated = await quoteService.updateQuote(quoteId, dto);
      setQuotes((prev) => prev.map((q) => (q.$id === quoteId ? updated : q)));
      return updated;
    } catch (err: any) {
      const msg = err?.message || 'Failed to update quote.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const convertToInvoice = async (quoteId: string) => {
    try {
      setError(null);
      const invoice = await quoteService.convertToInvoice(quoteId);
      // Update quote status locally to 'converted'
      setQuotes((prev) =>
        prev.map((q) => (q.$id === quoteId ? { ...q, status: 'converted' } : q))
      );
      return invoice;
    } catch (err: any) {
      const msg = err?.message || 'Failed to convert quote to invoice.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const deleteQuote = async (quoteId: string): Promise<void> => {
    try {
      setError(null);
      await quoteService.deleteQuote(quoteId);
      setQuotes((prev) => prev.filter((q) => q.$id !== quoteId));
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete quote.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchQuotes(query, statusFilter);
  };

  const handleStatusFilter = (status: string) => {
    setStatusFilter(status);
    fetchQuotes(searchQuery, status);
  };

  return {
    quotes,
    loading,
    error,
    searchQuery,
    setSearchQuery: handleSearch,
    statusFilter,
    setStatusFilter: handleStatusFilter,
    refetch: fetchQuotes,
    addQuote,
    updateQuote,
    convertToInvoice,
    deleteQuote,
    quoteCount: quotes.length,
  };
}
