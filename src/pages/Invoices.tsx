import React, { useState } from 'react';
import {
  Receipt,
  Plus,
  Search,
  Calendar,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  CreditCard,
} from 'lucide-react';
import { useInvoices } from '../hooks/useInvoices';
import { InvoiceModal } from '../components/InvoiceModal';
import { PaymentModal } from '../components/PaymentModal';
import { DeleteInvoiceDialog } from '../components/DeleteInvoiceDialog';
import { paymentService } from '../services/paymentService';
import { useAuth } from '../hooks/useAuth';
import type { InvoiceDocument, CreateInvoiceDTO, UpdateInvoiceDTO, InvoiceStatus, CreatePaymentDTO } from '../types';

interface InvoicesPageProps {
  onRecordPayment?: (invoice: InvoiceDocument) => void;
}

export const InvoicesPage: React.FC<InvoicesPageProps> = ({ onRecordPayment }) => {
  const { workspace, user } = useAuth();
  const {
    invoices,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    totalOutstanding,
    refetch,
  } = useInvoices();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceDocument | null>(null);
  const [deletingInvoice, setDeletingInvoice] = useState<InvoiceDocument | null>(null);
  const [payingInvoice, setPayingInvoice] = useState<InvoiceDocument | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  const handleOpenAddModal = () => {
    setEditingInvoice(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (invoice: InvoiceDocument) => {
    setEditingInvoice(invoice);
    setIsModalOpen(true);
  };

  const handleSaveInvoice = async (data: CreateInvoiceDTO | UpdateInvoiceDTO) => {
    if (editingInvoice) {
      await updateInvoice(editingInvoice.$id, data as UpdateInvoiceDTO);
      showFeedback('success', `Invoice updated successfully.`);
    } else {
      await addInvoice(data as CreateInvoiceDTO);
      showFeedback('success', `Invoice issued successfully.`);
    }
    await refetch();
  };

  const handlePaymentSubmit = async (data: CreatePaymentDTO) => {
    if (!workspace?.$id || !user?.$id) return;
    await paymentService.createPayment(workspace.$id, data, user.$id);
    showFeedback('success', `Payment of $${data.amount?.toFixed(2)} recorded and invoice updated.`);
    setPayingInvoice(null);
    await refetch();
  };

  const handleDeleteConfirm = async (invoiceId: string) => {
    await deleteInvoice(invoiceId);
    showFeedback('success', 'Invoice deleted successfully.');
  };

  const getStatusBadge = (status: InvoiceStatus) => {
    switch (status) {
      case 'paid':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Paid
          </span>
        );
      case 'partial':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Partial
          </span>
        );
      case 'sent':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            Sent / Pending
          </span>
        );
      case 'overdue':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            Overdue
          </span>
        );
      case 'draft':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
            Draft
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400">
            {status}
          </span>
        );
    }
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(val || 0);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Customer Invoices</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Manage billable invoices, due dates, and track customer payments.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col text-right pr-3 border-r border-slate-800">
            <span className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider">Total Outstanding</span>
            <span className="text-sm font-bold text-amber-400">{formatCurrency(totalOutstanding)}</span>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-indigo-600/20 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Invoice</span>
          </button>
        </div>
      </div>

      {/* Feedback Toast */}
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
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoices by number, client, or notes..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="w-full sm:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
            >
              <option value="all">All Invoices</option>
              <option value="sent">Sent / Pending</option>
              <option value="partial">Partially Paid</option>
              <option value="paid">Paid</option>
              <option value="overdue">Overdue</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-400 font-medium self-end md:self-auto">
          Showing <span className="text-white font-semibold">{invoices.length}</span> invoice(s)
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[300px]">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
          <p className="text-sm text-slate-400">Loading billing invoices from Appwrite...</p>
        </div>
      ) : error ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
          <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
          <h3 className="text-base font-bold text-white mb-1">Invoices Connection Notice</h3>
          <p className="text-xs text-slate-400 max-w-md mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700"
          >
            Retry Connection
          </button>
        </div>
      ) : invoices.length === 0 ? (
        /* Empty State */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[360px]">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
            <Receipt className="w-8 h-8" />
          </div>

          <h3 className="text-lg font-bold text-white tracking-tight mb-1">
            No invoices found
          </h3>
          <p className="text-slate-400 text-sm max-w-sm mb-6">
            {searchQuery || statusFilter !== 'all'
              ? 'No invoices match your filter criteria.'
              : 'Issue an invoice directly or convert an approved estimate to begin tracking payments.'}
          </p>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Invoice</span>
          </button>
        </div>
      ) : (
        /* Invoices Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {invoices.map((inv) => {
            const paid = inv.paid_amount !== undefined ? inv.paid_amount : (inv.amount_paid !== undefined ? inv.amount_paid : 0);
            const balance = Math.max(0, Math.round(((inv.total || 0) - paid) * 100) / 100);
            const isFullyPaid = inv.status === 'paid' || balance <= 0;

            return (
              <div
                key={inv.$id}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-lg border border-indigo-500/20">
                        {inv.invoice_number || `INV-${inv.$id.slice(0, 6)}`}
                      </span>
                      {getStatusBadge(inv.status)}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditModal(inv)}
                        className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Edit Invoice"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeletingInvoice(inv)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Delete Invoice"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mb-3">
                    <h3 className="font-bold text-white text-base leading-snug">
                      {inv.customer_name || 'Billed Client'}
                    </h3>
                  </div>

                  {inv.due_date && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-3">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>Due: {new Date(inv.due_date).toLocaleDateString()}</span>
                    </div>
                  )}

                  {/* Financial Breakdown Card */}
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5 text-xs mb-3">
                    <div className="flex items-center justify-between text-slate-400">
                      <span>Total Billed:</span>
                      <span className="text-white font-medium">{formatCurrency(inv.total)}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                      <span>Amount Paid:</span>
                      <span className="text-emerald-400 font-medium">{formatCurrency(paid)}</span>
                    </div>
                    <div className="flex items-center justify-between font-bold pt-1 border-t border-slate-800">
                      <span className="text-slate-300">Balance Due:</span>
                      <span className={balance > 0 ? 'text-amber-400' : 'text-slate-400'}>
                        {formatCurrency(balance > 0 ? balance : 0)}
                      </span>
                    </div>
                  </div>

                  {inv.notes && (
                    <div className="p-2 bg-slate-950/60 border border-slate-800/80 rounded-xl text-[11px] text-slate-400 italic line-clamp-2">
                      "{inv.notes}"
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between">
                  <span className="font-mono text-slate-500 text-[10px]">ID: {inv.$id.slice(0, 8)}</span>

                  {!isFullyPaid && (
                    <button
                      onClick={() => {
                        if (onRecordPayment) {
                          onRecordPayment(inv);
                        } else {
                          setPayingInvoice(inv);
                        }
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>Record Payment</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Invoice Modal */}
      <InvoiceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveInvoice}
        initialData={editingInvoice}
      />

      {/* Payment Modal */}
      {payingInvoice && (
        <PaymentModal
          isOpen={true}
          onClose={() => setPayingInvoice(null)}
          onSubmit={async (pData) => {
            await handlePaymentSubmit(pData as CreatePaymentDTO);
          }}
          preSelectedInvoice={payingInvoice}
        />
      )}

      {/* Delete Dialog */}
      <DeleteInvoiceDialog
        invoice={deletingInvoice}
        onClose={() => setDeletingInvoice(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};
