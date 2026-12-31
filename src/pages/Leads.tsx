import React, { useState } from 'react';
import {
  Sparkles,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Calendar,
  Share2,
  UserPlus,
} from 'lucide-react';
import { useLeads } from '../hooks/useLeads';
import { leadService } from '../services/leadService';
import { LeadModal } from '../components/LeadModal';
import { DeleteLeadDialog } from '../components/DeleteLeadDialog';
import type {
  LeadDocument,
  CreateLeadDTO,
  UpdateLeadDTO,
  LeadStatus,
  LeadPriority,
} from '../types';

export const LeadsPage: React.FC = () => {
  const {
    leads,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    addLead,
    updateLead,
    deleteLead,
    refetch,
  } = useLeads();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadDocument | null>(null);
  const [deletingLead, setDeletingLead] = useState<LeadDocument | null>(null);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  const handleConvertToCustomer = async (lead: LeadDocument) => {
    setConvertingId(lead.$id);
    try {
      const res = await leadService.convertToCustomer(lead.$id);
      showFeedback('success', `Lead "${lead.customer_name || lead.title}" successfully converted to customer "${res.customer.name}"!`);
      await refetch();
    } catch (err: any) {
      showFeedback('error', err?.message || 'Failed to convert lead into customer.');
    } finally {
      setConvertingId(null);
    }
  };

  const handleOpenAddModal = () => {
    setEditingLead(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (lead: LeadDocument) => {
    setEditingLead(lead);
    setIsModalOpen(true);
  };

  const handleSaveLead = async (data: CreateLeadDTO | UpdateLeadDTO) => {
    if (editingLead) {
      await updateLead(editingLead.$id, data as UpdateLeadDTO);
      showFeedback('success', `Lead "${data.title || editingLead.title}" updated successfully.`);
    } else {
      await addLead(data as CreateLeadDTO);
      showFeedback('success', `Lead "${data.title}" created successfully.`);
    }
  };

  const handleDeleteConfirm = async (leadId: string) => {
    await deleteLead(leadId);
    showFeedback('success', 'Lead deleted successfully.');
  };

  const getStatusBadge = (status: LeadStatus) => {
    switch (status) {
      case 'new':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            New
          </span>
        );
      case 'contacted':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Contacted
          </span>
        );
      case 'qualified':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">
            Qualified
          </span>
        );
      case 'estimate_sent':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            Estimate Sent
          </span>
        );
      case 'won':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Won
          </span>
        );
      case 'lost':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
            Lost
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
            {status}
          </span>
        );
    }
  };

  const getPriorityIndicator = (priority: LeadPriority) => {
    switch (priority) {
      case 'urgent':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-400">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            Urgent
          </span>
        );
      case 'high':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            High
          </span>
        );
      case 'medium':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-yellow-400">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-500"></span>
            Medium
          </span>
        );
      case 'low':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>
            Low
          </span>
        );
      default:
        return null;
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    try {
      const d = new Date(dateString);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  const formatCurrency = (val?: number) => {
    if (val === undefined || val === null) return null;
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Leads</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Track prospective jobs, estimate requests, and client inquiries.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-indigo-600/20 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>+ Add Lead</span>
        </button>
      </div>

      {/* Success / Error Feedback Toast Banner */}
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

      {/* Search and Filters Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto flex-1">
          {/* Search box */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search leads by title, customer, phone, email..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Status Filter */}
          <div className="w-full sm:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="contacted">Contacted</option>
              <option value="qualified">Qualified</option>
              <option value="estimate_sent">Estimate Sent</option>
              <option value="won">Won</option>
              <option value="lost">Lost</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-400 font-medium self-end md:self-auto">
          Showing <span className="text-white font-semibold">{leads.length}</span> lead(s)
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[300px]">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
          <p className="text-sm text-slate-400">Loading workspace leads from Appwrite Cloud...</p>
        </div>
      ) : error ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
          <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
          <h3 className="text-base font-bold text-white mb-1">Database Connection Notice</h3>
          <p className="text-xs text-slate-400 max-w-md mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700"
          >
            Retry Connection
          </button>
        </div>
      ) : leads.length === 0 ? (
        /* Empty State */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[360px]">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
            <Sparkles className="w-8 h-8" />
          </div>

          <h3 className="text-lg font-bold text-white tracking-tight mb-1">
            No leads found
          </h3>
          <p className="text-slate-400 text-sm max-w-sm mb-6">
            {searchQuery || statusFilter !== 'all'
              ? 'No leads matching the current filter criteria.'
              : 'Start tracking new service opportunities and client inquiries.'}
          </p>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Lead</span>
          </button>
        </div>
      ) : (
        /* Leads Grid / Cards List */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {leads.map((l) => (
            <div
              key={l.$id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header row: Status badge, Priority, Actions */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getStatusBadge(l.status)}
                    {getPriorityIndicator(l.priority)}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleConvertToCustomer(l)}
                      disabled={convertingId === l.$id}
                      className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                      title="Convert to Customer"
                    >
                      {convertingId === l.$id ? (
                        <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                      ) : (
                        <UserPlus className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleOpenEditModal(l)}
                      className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Edit Lead"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingLead(l)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Delete Lead"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Lead Title & Customer Name */}
                <div className="mb-3">
                  <h3 className="font-bold text-white text-base leading-snug">{l.title}</h3>
                  <div className="text-xs text-indigo-400 font-medium mt-0.5">
                    Client: <span className="text-slate-200">{l.customer_name}</span>
                  </div>
                </div>

                {/* Estimated Value & Source */}
                <div className="flex items-center gap-3 text-xs text-slate-400 mb-3 pb-3 border-b border-slate-800/60">
                  {l.estimated_value !== undefined && l.estimated_value !== null ? (
                    <div className="flex items-center gap-1 text-emerald-400 font-semibold">
                      <DollarSign className="w-3.5 h-3.5" />
                      <span>{formatCurrency(l.estimated_value)}</span>
                    </div>
                  ) : (
                    <span className="text-slate-500 italic text-[11px]">No estimate</span>
                  )}

                  {l.source && (
                    <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                      <Share2 className="w-3 h-3 text-slate-500" />
                      <span className="capitalize">{l.source}</span>
                    </div>
                  )}
                </div>

                {/* Contact details */}
                <div className="space-y-1.5 text-xs text-slate-300">
                  {l.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{l.phone}</span>
                    </div>
                  )}

                  {l.email && (
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{l.email}</span>
                    </div>
                  )}

                  {l.address && (
                    <div className="flex items-center gap-2 truncate">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate">{l.address}</span>
                    </div>
                  )}

                  {l.notes && (
                    <div className="mt-2.5 p-2 bg-slate-950/80 border border-slate-800 rounded-xl text-[11px] text-slate-400 italic line-clamp-2">
                      "{l.notes}"
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer: Date & ID */}
              <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>{formatDate(l.created_at)}</span>
                </div>
                <span className="font-mono">ID: {l.$id.slice(0, 8)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Lead Create/Edit Modal */}
      <LeadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveLead}
        initialData={editingLead}
      />

      {/* Lead Delete Confirmation Dialog */}
      <DeleteLeadDialog
        lead={deletingLead}
        onClose={() => setDeletingLead(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};
