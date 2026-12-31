import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { customerService } from '../services/customerService';
import type { CustomerDocument, CreateCustomerDTO, UpdateCustomerDTO } from '../types';

export function useCustomers() {
  const { workspace, user } = useAuth();
  const [customers, setCustomers] = useState<CustomerDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const workspaceId = workspace?.$id;

  const fetchCustomers = useCallback(
    async (search?: string) => {
      if (!workspaceId) {
        setCustomers([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = await customerService.getCustomers(workspaceId, search ?? searchQuery);
        setCustomers(data);
      } catch (err: any) {
        const msg = err?.message || 'Failed to load customers from Appwrite database.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [workspaceId, searchQuery]
  );

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const addCustomer = async (dto: CreateCustomerDTO): Promise<CustomerDocument> => {
    if (!workspaceId || !user) {
      throw new Error('Workspace or User context missing.');
    }
    try {
      setError(null);
      const newCustomer = await customerService.createCustomer(workspaceId, dto, user.$id);
      setCustomers((prev) => [newCustomer, ...prev]);
      return newCustomer;
    } catch (err: any) {
      const msg = err?.message || 'Failed to create customer.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const updateCustomer = async (
    customerId: string,
    dto: UpdateCustomerDTO
  ): Promise<CustomerDocument> => {
    try {
      setError(null);
      const updated = await customerService.updateCustomer(customerId, dto);
      setCustomers((prev) => prev.map((c) => (c.$id === customerId ? updated : c)));
      return updated;
    } catch (err: any) {
      const msg = err?.message || 'Failed to update customer.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const deleteCustomer = async (customerId: string): Promise<void> => {
    try {
      setError(null);
      await customerService.deleteCustomer(customerId);
      setCustomers((prev) => prev.filter((c) => c.$id !== customerId));
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete customer.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchCustomers(query);
  };

  return {
    customers,
    loading,
    error,
    searchQuery,
    setSearchQuery: handleSearch,
    refetch: fetchCustomers,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    customerCount: customers.length,
  };
}
