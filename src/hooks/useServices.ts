import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';
import { serviceService } from '../services/serviceService';
import type { ServiceDocument, CreateServiceDTO, UpdateServiceDTO } from '../types';

export function useServices() {
  const { workspace, user } = useAuth();
  const [services, setServices] = useState<ServiceDocument[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const workspaceId = workspace?.$id;

  const fetchServices = useCallback(
    async (search?: string) => {
      if (!workspaceId) {
        setServices([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const data = await serviceService.getServices(workspaceId, search ?? searchQuery);
        setServices(data);
      } catch (err: any) {
        const msg = err?.message || 'Failed to load services from Appwrite database.';
        setError(msg);
      } finally {
        setLoading(false);
      }
    },
    [workspaceId, searchQuery]
  );

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const addService = async (dto: CreateServiceDTO): Promise<ServiceDocument> => {
    if (!workspaceId || !user) {
      throw new Error('Workspace or User context missing.');
    }
    try {
      setError(null);
      const newService = await serviceService.createService(workspaceId, dto, user.$id);
      setServices((prev) => [newService, ...prev]);
      return newService;
    } catch (err: any) {
      const msg = err?.message || 'Failed to create service.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const updateService = async (
    serviceId: string,
    dto: UpdateServiceDTO
  ): Promise<ServiceDocument> => {
    try {
      setError(null);
      const updated = await serviceService.updateService(serviceId, dto);
      setServices((prev) => prev.map((s) => (s.$id === serviceId ? updated : s)));
      return updated;
    } catch (err: any) {
      const msg = err?.message || 'Failed to update service.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const deleteService = async (serviceId: string): Promise<void> => {
    try {
      setError(null);
      await serviceService.deleteService(serviceId);
      setServices((prev) => prev.filter((s) => s.$id !== serviceId));
    } catch (err: any) {
      const msg = err?.message || 'Failed to delete service.';
      setError(msg);
      throw new Error(msg);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    fetchServices(query);
  };

  return {
    services,
    loading,
    error,
    searchQuery,
    setSearchQuery: handleSearch,
    refetch: fetchServices,
    addService,
    updateService,
    deleteService,
    serviceCount: services.length,
  };
}
