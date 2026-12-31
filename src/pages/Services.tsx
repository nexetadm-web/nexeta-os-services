import React, { useState } from 'react';
import {
  Wrench,
  Plus,
  Search,
  Clock,
  DollarSign,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { useServices } from '../hooks/useServices';
import { ServiceModal } from '../components/ServiceModal';
import { DeleteServiceDialog } from '../components/DeleteServiceDialog';
import type { ServiceDocument, CreateServiceDTO, UpdateServiceDTO } from '../types';

export const ServicesPage: React.FC = () => {
  const {
    services,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    addService,
    updateService,
    deleteService,
  } = useServices();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceDocument | null>(null);
  const [deletingService, setDeletingService] = useState<ServiceDocument | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  const handleOpenAddModal = () => {
    setEditingService(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (service: ServiceDocument) => {
    setEditingService(service);
    setIsModalOpen(true);
  };

  const handleSaveService = async (data: CreateServiceDTO | UpdateServiceDTO) => {
    if (editingService) {
      await updateService(editingService.$id, data as UpdateServiceDTO);
      showFeedback('success', `Service "${data.name || editingService.name}" updated successfully.`);
    } else {
      await addService(data as CreateServiceDTO);
      showFeedback('success', `Service "${data.name}" added to catalog.`);
    }
  };

  const handleDeleteConfirm = async (serviceId: string) => {
    await deleteService(serviceId);
    showFeedback('success', 'Service deleted successfully.');
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Services Catalog</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Manage your service offerings, standard pricing, and estimated durations.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-indigo-600/20 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Service</span>
        </button>
      </div>

      {/* Success / Error Feedback Toast */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-center justify-between text-xs font-medium transition-all ${
            feedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-white text-xs font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Search Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search services by name or description..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        <div className="text-xs text-slate-400 font-medium self-end md:self-auto">
          Showing <span className="text-white font-semibold">{services.length}</span> service(s)
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[300px]">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
          <p className="text-sm text-slate-400">Loading services catalog from Appwrite...</p>
        </div>
      ) : error ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
          <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
          <h3 className="text-base font-bold text-white mb-1">Catalog Connection Notice</h3>
          <p className="text-xs text-slate-400 max-w-md mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700"
          >
            Retry Connection
          </button>
        </div>
      ) : services.length === 0 ? (
        /* Empty State */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[360px]">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
            <Wrench className="w-8 h-8" />
          </div>

          <h3 className="text-lg font-bold text-white tracking-tight mb-1">
            No services in catalog
          </h3>
          <p className="text-slate-400 text-sm max-w-sm mb-6">
            {searchQuery
              ? 'No services matching your search term.'
              : 'Add your business services, hourly rates, and standard pricing to get started.'}
          </p>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Service</span>
          </button>
        </div>
      ) : (
        /* Services Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((s) => (
            <div
              key={s.$id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                        s.active !== false
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {s.active !== false ? (
                        <>
                          <CheckCircle className="w-3 h-3 text-emerald-400" />
                          <span>Active</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3 h-3 text-slate-400" />
                          <span>Inactive</span>
                        </>
                      )}
                    </span>
                    {s.duration && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded-md border border-slate-800">
                        <Clock className="w-3 h-3 text-slate-500" />
                        <span>{s.duration} min</span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditModal(s)}
                      className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Edit Service"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingService(s)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Delete Service"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mb-3">
                  <h3 className="font-bold text-white text-base leading-snug">{s.name}</h3>
                  <div className="flex items-center gap-1 text-emerald-400 font-bold text-lg mt-1">
                    <DollarSign className="w-4 h-4 shrink-0 -mr-0.5" />
                    <span>{formatCurrency(s.price).replace('$', '')}</span>
                  </div>
                </div>

                {s.description && (
                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed mb-3">
                    {s.description}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500">
                <span>Standard Rate</span>
                <span className="font-mono">ID: {s.$id.slice(0, 8)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Service Add/Edit Modal */}
      <ServiceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveService}
        initialData={editingService}
      />

      {/* Service Delete Confirmation Dialog */}
      <DeleteServiceDialog
        service={deletingService}
        onClose={() => setDeletingService(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};
