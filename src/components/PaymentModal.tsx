import React, { useState, useEffect } from 'react';
import {
  X,
  CreditCard,
  Receipt,
  DollarSign,
  Calendar,
  FileText,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import { useInvoices } from '../hooks/useInvoices';
import type { InvoiceDocument, CreatePaymentDTO, UpdatePaymentDTO, PaymentDocument, PaymentMethod } from '../types';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreatePaymentDTO | UpdatePaymentDTO) => Promise<void>;
  preSelectedInvoice?: InvoiceDocument | null;
  initialData?: PaymentDocument | null;
}

const PAYMENT_METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'credit_card', label: 'Credit Card' },
  { id: 'debit_card', label: 'Debit Card' },
  { id: 'bank_transfer', label: 'Bank Transfer / ACH' },
  { id: 'cash', label: 'Cash' },
  { id: 'check', label: 'Check' },
  { id: 'other', label: 'Other' },
];

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  preSelectedInvoice,
  initialData,
}) => {
  const { invoices, refetch: refetchInvoices } = useInvoices();

  const [invoiceId, setInvoiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit_card');
  const [paymentDate, setPaymentDate] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && refetchInvoices) {
      refetchInvoices();
    }
  }, [isOpen, refetchInvoices]);

  useEffect(() => {
    if (initialData) {
      setInvoiceId(initialData.invoice_id || '');
      setAmount(initialData.amount ? String(initialData.amount) : '');
      const method = (initialData.payment_method || initialData.method || 'credit_card') as PaymentMethod;
      setPaymentMethod(method);
      setPaymentDate(initialData.payment_date ? initialData.payment_date.slice(0, 10) : new Date().toISOString().slice(0, 10));
      setReference(initialData.reference || '');
      setNotes(initialData.notes || '');
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setPaymentDate(today);
      setPaymentMethod('credit_card');
      setReference('');
      setNotes('');

      if (preSelectedInvoice) {
        setInvoiceId(preSelectedInvoice.$id);
        const paid = preSelectedInvoice.paid_amount !== undefined ? preSelectedInvoice.paid_amount : (preSelectedInvoice.amount_paid !== undefined ? preSelectedInvoice.amount_paid : 0);
        const bal = preSelectedInvoice.balance !== undefined
          ? preSelectedInvoice.balance
          : Math.max(0, Math.round(((preSelectedInvoice.total || 0) - paid) * 100) / 100);
        setAmount(bal > 0 ? String(bal) : String(preSelectedInvoice.total || ''));
      } else {
        setInvoiceId('');
        setAmount('');
      }
    }
    setError(null);
  }, [preSelectedInvoice, initialData, isOpen]);

  const selectedInvoice = invoices.find((inv) => inv.$id === invoiceId) || preSelectedInvoice;
  const selPaid = selectedInvoice ? (selectedInvoice.paid_amount !== undefined ? selectedInvoice.paid_amount : (selectedInvoice.amount_paid !== undefined ? selectedInvoice.amount_paid : 0)) : 0;
  const currentBalance = selectedInvoice
    ? (selectedInvoice.balance !== undefined
        ? selectedInvoice.balance
        : Math.max(0, Math.round(((selectedInvoice.total || 0) - selPaid) * 100) / 100))
    : 0;

  const handleInvoiceChange = (id: string) => {
    setInvoiceId(id);
    const inv = invoices.find((i) => i.$id === id);
    if (inv) {
      const paid = inv.paid_amount !== undefined ? inv.paid_amount : (inv.amount_paid !== undefined ? inv.amount_paid : 0);
      const bal = inv.balance !== undefined ? inv.balance : Math.max(0, Math.round(((inv.total || 0) - paid) * 100) / 100);
      setAmount(bal > 0 ? String(bal) : String(inv.total || ''));
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceId) {
      setError('Please select an invoice to apply this payment.');
      return;
    }

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid payment amount greater than zero.');
      return;
    }

    if (!initialData && currentBalance <= 0 && (selectedInvoice?.total || 0) > 0) {
      setError('This invoice has already been fully paid.');
      return;
    }

    const maxAllowed = currentBalance + (initialData ? (initialData.amount || 0) : 0);
    if (currentBalance > 0 && parsedAmount > maxAllowed + 0.01) {
      setError(`Payment amount ($${parsedAmount.toFixed(2)}) exceeds maximum allowable balance ($${maxAllowed.toFixed(2)}).`);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await onSubmit({
        invoice_id: invoiceId,
        customer_id: selectedInvoice?.customer_id,
        amount: parsedAmount,
        payment_method: paymentMethod,
        payment_date: paymentDate ? new Date(paymentDate).toISOString() : undefined,
        reference: reference.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || (initialData ? 'Failed to update payment.' : 'Failed to record payment.'));
    } finally {
      setLoading(false);
    }
  };

  const isEdit = !!initialData;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {isEdit ? 'Edit Payment Record' : 'Record Customer Payment'}
            </h2>
            <p className="text-xs text-slate-400">
              {isEdit ? 'Update transaction details or payment amount.' : 'Apply a full or partial payment to a customer invoice.'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Target Invoice */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Select Invoice to Pay <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <Receipt className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <select
                required
                value={invoiceId}
                onChange={(e) => handleInvoiceChange(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">Select unpaid invoice...</option>
                {invoices.map((inv) => {
                  const bal = inv.balance !== undefined ? inv.balance : (inv.total || 0) - (inv.paid_amount || 0);
                  return (
                    <option key={inv.$id} value={inv.$id}>
                      {inv.invoice_number || inv.$id.slice(0, 8)} - {inv.customer_name} (Bal: ${bal.toFixed(2)})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {selectedInvoice && (
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
              <span className="text-slate-400">Remaining Balance:</span>
              <span className="font-bold text-emerald-400 text-sm">
                ${currentBalance > 0 ? currentBalance.toFixed(2) : '0.00'}
              </span>
            </div>
          )}

          {/* Payment Amount & Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Payment Amount ($) <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Payment Method <span className="text-rose-400">*</span>
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Payment Date & Reference */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Payment Date <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Reference / Check #
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. Check #4021 or Auth #928"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Receipt Notes (Optional)
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Memo or deposit details..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-medium text-xs px-4 py-2 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>Confirm & Apply Payment</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
