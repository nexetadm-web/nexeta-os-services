import React, { useState } from 'react';
import {
  CreditCard,
  Plus,
  Search,
  Receipt,
  User,
  Calendar,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  DollarSign,
  Tag,
} from 'lucide-react';
import { usePayments } from '../hooks/usePayments';
import { PaymentModal } from '../components/PaymentModal';
import { DeletePaymentDialog } from '../components/DeletePaymentDialog';
import type { PaymentDocument, CreatePaymentDTO, UpdatePaymentDTO, PaymentMethod } from '../types';

export const PaymentsPage: React.FC = () => {
  const {
    payments,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    addPayment,
    updatePayment,
    deletePayment,
    totalCollected,
  } = usePayments();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentDocument | null>(null);
  const [deletingPayment, setDeletingPayment] = useState<PaymentDocument | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  const handleOpenAddModal = () => {
    setEditingPayment(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (payment: PaymentDocument) => {
    setEditingPayment(payment);
    setIsModalOpen(true);
  };

  const handleSavePayment = async (data: CreatePaymentDTO | UpdatePaymentDTO) => {
    if (editingPayment) {
      await updatePayment(editingPayment.$id, data as UpdatePaymentDTO);
      showFeedback('success', `Payment record updated successfully.`);
    } else {
      await addPayment(data as CreatePaymentDTO);
      showFeedback('success', `Payment of $${data.amount?.toFixed(2)} recorded and invoice updated.`);
    }
  };

  const handleDeleteConfirm = async (paymentId: string) => {
    await deletePayment(paymentId);
    showFeedback('success', 'Payment voided and invoice balance restored.');
  };

  const getMethodBadge = (method: PaymentMethod) => {
    switch (method) {
      case 'credit_card':
        return <span className="text-[11px] font-semibold text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-lg border border-indigo-500/20">Credit Card</span>;
      case 'debit_card':
        return <span className="text-[11px] font-semibold text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded-lg border border-blue-500/20">Debit Card</span>;
      case 'bank_transfer':
        return <span className="text-[11px] font-semibold text-cyan-400 bg-cyan-500/10 px-2.5 py-0.5 rounded-lg border border-cyan-500/20">Bank Transfer / ACH</span>;
      case 'cash':
        return <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/20">Cash</span>;
      case 'check':
        return <span className="text-[11px] font-semibold text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-lg border border-amber-500/20">Check</span>;
      default:
        return <span className="text-[11px] font-semibold text-slate-400 bg-slate-800 px-2.5 py-0.5 rounded-lg">Other</span>;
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
          <h1 className="text-2xl font-bold text-white tracking-tight">Payments & Receipts</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Track received client payments, transaction methods, and invoice balances.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col text-right pr-3 border-r border-slate-800">
            <span className="text-[10px] uppercase font-semibold text-slate-500 tracking-wider">Total Collected</span>
            <span className="text-sm font-bold text-emerald-400">{formatCurrency(totalCollected)}</span>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-emerald-600/20 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>+ Record Payment</span>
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

      {/* Search Toolbar */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search payments by receipt #, invoice, customer..."
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        <div className="text-xs text-slate-400 font-medium self-end md:self-auto">
          Showing <span className="text-white font-semibold">{payments.length}</span> payment(s)
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[300px]">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
          <p className="text-sm text-slate-400">Loading payment ledger from Appwrite...</p>
        </div>
      ) : error ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
          <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
          <h3 className="text-base font-bold text-white mb-1">Ledger Connection Notice</h3>
          <p className="text-xs text-slate-400 max-w-md mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700"
          >
            Retry Connection
          </button>
        </div>
      ) : payments.length === 0 ? (
        /* Empty State */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[360px]">
          <div className="w-16 h-16 rounded-2xl bg-emerald-600/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
            <CreditCard className="w-8 h-8" />
          </div>

          <h3 className="text-lg font-bold text-white tracking-tight mb-1">
            No payments recorded
          </h3>
          <p className="text-slate-400 text-sm max-w-sm mb-6">
            {searchQuery
              ? 'No payments matching your search criteria.'
              : 'Record customer payments for issued invoices to update balances and generate receipts.'}
          </p>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Record Payment</span>
          </button>
        </div>
      ) : (
        /* Payments Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {payments.map((p) => (
            <div
              key={p.$id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/20">
                      {p.payment_number || `PAY-${p.$id.slice(0, 6)}`}
                    </span>
                    {getMethodBadge(p.payment_method)}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditModal(p)}
                      className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      title="Edit Payment"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingPayment(p)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      title="Void / Delete Payment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mb-3">
                  <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Amount Received</span>
                  <div className="flex items-center gap-1 text-emerald-400 font-black text-2xl mt-0.5">
                    <DollarSign className="w-5 h-5 -mr-1" />
                    <span>{formatCurrency(p.amount).replace('$', '')}</span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-300 py-2 border-t border-slate-800/60">
                  <div className="flex items-center gap-1.5 truncate">
                    <Receipt className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span className="text-slate-400">Invoice: <span className="text-slate-200 font-medium">{p.invoice_number}</span></span>
                  </div>

                  <div className="flex items-center gap-1.5 truncate">
                    <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="text-slate-300 truncate">{p.customer_name}</span>
                  </div>

                  {p.reference && (
                    <div className="flex items-center gap-1.5 truncate text-[11px]">
                      <Tag className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="text-slate-400">Ref: {p.reference}</span>
                    </div>
                  )}

                  {p.payment_date && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{new Date(p.payment_date).toLocaleDateString()}</span>
                    </div>
                  )}

                  {p.notes && (
                    <div className="mt-2 p-2 bg-slate-950/60 border border-slate-800/80 rounded-xl text-[11px] text-slate-400 italic line-clamp-2">
                      "{p.notes}"
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-500">
                <span>Receipt Verified</span>
                <span className="font-mono">ID: {p.$id.slice(0, 8)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Payment Modal */}
      <PaymentModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPayment(null);
        }}
        onSubmit={handleSavePayment}
        initialData={editingPayment}
      />

      {/* Delete Dialog */}
      <DeletePaymentDialog
        payment={deletingPayment}
        onClose={() => setDeletingPayment(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};
