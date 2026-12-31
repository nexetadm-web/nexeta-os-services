import React, { useState, useEffect } from 'react';
import {
  X,
  Receipt,
  Users,
  Briefcase,
  Plus,
  Trash2,
  Calendar,
  Loader2,
  Wrench,
} from 'lucide-react';
import { useCustomers } from '../hooks/useCustomers';
import { useJobs } from '../hooks/useJobs';
import { useServices } from '../hooks/useServices';
import { useAuth } from '../hooks/useAuth';
import type { InvoiceDocument, CreateInvoiceDTO, UpdateInvoiceDTO, InvoiceStatus, InvoiceLineItem } from '../types';

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateInvoiceDTO | UpdateInvoiceDTO) => Promise<void>;
  initialData?: InvoiceDocument | null;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const { workspace } = useAuth();
  const { customers } = useCustomers();
  const { jobs } = useJobs();
  const { services } = useServices();

  const [customerId, setCustomerId] = useState('');
  const [jobId, setJobId] = useState('');
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([
    { description: 'Service Work Completed', quantity: 1, unit_price: 150, total: 150 },
  ]);
  const [taxRate, setTaxRate] = useState<string>('0');
  const [dueDate, setDueDate] = useState('');
  const [status, setStatus] = useState<InvoiceStatus>('sent');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setCustomerId(initialData.customer_id || '');
      setJobId(initialData.job_id || '');
      setStatus(initialData.status || 'sent');
      setDueDate(initialData.due_date ? initialData.due_date.slice(0, 10) : '');
      setNotes(initialData.notes || '');

      let parsedItems: InvoiceLineItem[] = [];
      try {
        parsedItems = typeof initialData.line_items === 'string' ? JSON.parse(initialData.line_items) : initialData.line_items;
      } catch {
        parsedItems = [];
      }
      setLineItems(
        parsedItems.length > 0
          ? parsedItems
          : [{ description: 'Service Labor', quantity: 1, unit_price: 0, total: 0 }]
      );
    } else {
      let defaultTax = '0';
      let dueDaysNum = 14;
      try {
        if (workspace?.$id) {
          const saved = localStorage.getItem(`nexeta_billing_pref_${workspace.$id}`);
          if (saved) {
            const p = JSON.parse(saved);
            if (p.taxRate !== undefined) defaultTax = String(p.taxRate);
            if (p.dueDays !== undefined && !isNaN(Number(p.dueDays))) dueDaysNum = Number(p.dueDays);
          }
        }
      } catch {
        // Ignore localStorage error
      }

      setCustomerId('');
      setJobId('');
      setLineItems([
        { description: 'Standard Service Completed', quantity: 1, unit_price: 150, total: 150 },
      ]);
      setTaxRate(defaultTax);
      const inDueDays = new Date(Date.now() + dueDaysNum * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      setDueDate(inDueDays);
      setStatus('sent');
      setNotes(`Payment due within ${dueDaysNum} days of receipt. Thank you for your business!`);
    }
    setError(null);
  }, [initialData, isOpen]);

  const handleAddLineItem = () => {
    setLineItems((prev) => [
      ...prev,
      { description: '', quantity: 1, unit_price: 0, total: 0 },
    ]);
  };

  const handleQuickAddService = (sId: string) => {
    if (!sId) return;
    const s = services.find((srv) => srv.$id === sId);
    if (s) {
      setLineItems((prev) => [
        ...prev,
        {
          description: s.name,
          quantity: 1,
          unit_price: s.price,
          total: s.price,
        },
      ]);
    }
  };

  const handleUpdateLineItem = (
    index: number,
    field: keyof InvoiceLineItem,
    value: string | number
  ) => {
    setLineItems((prev) => {
      const copy = [...prev];
      const item = { ...copy[index] };

      if (field === 'description') {
        item.description = String(value);
      } else if (field === 'quantity') {
        const qty = parseFloat(String(value)) || 0;
        item.quantity = qty;
        item.total = Math.round(qty * item.unit_price * 100) / 100;
      } else if (field === 'unit_price') {
        const prc = parseFloat(String(value)) || 0;
        item.unit_price = prc;
        item.total = Math.round(item.quantity * prc * 100) / 100;
      }

      copy[index] = item;
      return copy;
    });
  };

  const handleRemoveLineItem = (index: number) => {
    if (lineItems.length <= 1) return;
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Live calculation
  const subtotal = lineItems.reduce((acc, item) => acc + (item.total || 0), 0);
  const taxAmount = (subtotal * (parseFloat(taxRate) || 0)) / 100;
  const calculatedTotal = subtotal + taxAmount;
  const isEdit = !!initialData;
  const initialPaid = initialData ? (initialData.paid_amount !== undefined ? initialData.paid_amount : (initialData.amount_paid || 0)) : 0;
  const remainingBalance = Math.max(0, Math.round((calculatedTotal - initialPaid) * 100) / 100);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) {
      setError('Please select a customer for this invoice.');
      return;
    }
    if (lineItems.length === 0 || !lineItems[0].description.trim()) {
      setError('Please add at least one line item with a description.');
      return;
    }

    setLoading(true);
    setError(null);

    const selectedCustomer = customers.find((c) => c.$id === customerId);

    let finalStatus = status;
    if (isEdit && initialPaid > 0) {
      if (remainingBalance <= 0) {
        finalStatus = 'paid';
      } else if (status !== 'void') {
        finalStatus = 'partial';
      }
    }

    try {
      const payload: CreateInvoiceDTO | UpdateInvoiceDTO = {
        customer_id: customerId,
        customer_name: selectedCustomer?.name,
        job_id: jobId || undefined,
        line_items: lineItems.map((item) => ({
          description: item.description.trim(),
          quantity: Number(item.quantity) || 1,
          unit_price: Number(item.unit_price) || 0,
          total: Math.round((Number(item.quantity) || 1) * (Number(item.unit_price) || 0) * 100) / 100,
        })),
        tax: taxAmount,
        due_date: dueDate ? new Date(dueDate).toISOString() : undefined,
        status: finalStatus,
        notes: notes.trim() || undefined,
      };

      await onSubmit(payload);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save invoice.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {isEdit ? 'Edit Customer Invoice' : 'Create New Invoice'}
            </h2>
            <p className="text-xs text-slate-400">
              Bill client for completed work, track payment due dates and receipts.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer & Job Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Billed Customer <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Users className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <select
                  required
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Select customer...</option>
                  {customers.map((c) => (
                    <option key={c.$id} value={c.$id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Related Service Job (Optional)
              </label>
              <div className="relative">
                <Briefcase className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <select
                  value={jobId}
                  onChange={(e) => setJobId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">None / Direct Invoice</option>
                  {jobs.map((j) => (
                    <option key={j.$id} value={j.$id}>
                      {j.title} ({j.customer_name})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="border border-slate-800 rounded-xl p-3 bg-slate-950/60 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Itemized Charges
              </span>
              {services.length > 0 && (
                <div className="flex items-center gap-2">
                  <Wrench className="w-3.5 h-3.5 text-indigo-400" />
                  <select
                    onChange={(e) => {
                      handleQuickAddService(e.target.value);
                      e.target.value = '';
                    }}
                    className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-300 focus:outline-none"
                  >
                    <option value="">+ Add From Catalog</option>
                    {services.map((s) => (
                      <option key={s.$id} value={s.$id}>
                        {s.name} (${s.price})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="space-y-2">
              {lineItems.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Description of work or charge"
                    value={item.description}
                    onChange={(e) => handleUpdateLineItem(index, 'description', e.target.value)}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={item.quantity}
                    onChange={(e) => handleUpdateLineItem(index, 'quantity', e.target.value)}
                    className="w-16 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white text-center focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Rate"
                    value={item.unit_price}
                    onChange={(e) => handleUpdateLineItem(index, 'unit_price', e.target.value)}
                    className="w-24 bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-white text-right focus:outline-none focus:border-indigo-500"
                  />
                  <span className="w-20 text-right text-xs font-semibold text-slate-200">
                    ${item.total.toFixed(2)}
                  </span>
                  <button
                    type="button"
                    disabled={lineItems.length <= 1}
                    onClick={() => handleRemoveLineItem(index)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 disabled:opacity-30 rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleAddLineItem}
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 pt-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Charge</span>
            </button>
          </div>

          {/* Subtotal, Due Date, Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Invoice Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InvoiceStatus)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 capitalize"
              >
                <option value="draft">Draft</option>
                <option value="sent">Sent / Pending</option>
                <option value="partial">Partially Paid</option>
                <option value="paid">Fully Paid</option>
                <option value="overdue">Overdue</option>
                <option value="void">Void</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Payment Due Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Total Display */}
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex flex-col justify-between space-y-1 text-xs">
              <div className="flex items-center justify-between text-slate-400">
                <span>Subtotal:</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between font-bold text-white pt-1 border-t border-slate-800">
                <span>Total Amount:</span>
                <span className="text-indigo-400 font-bold">${calculatedTotal.toFixed(2)}</span>
              </div>
              {isEdit && initialPaid > 0 && (
                <>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>Amount Paid:</span>
                    <span className="text-emerald-400 font-semibold">${initialPaid.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between font-bold pt-1 border-t border-slate-800">
                    <span className="text-slate-300">Remaining Balance:</span>
                    <span className={remainingBalance > 0 ? 'text-amber-400' : 'text-slate-400'}>
                      ${remainingBalance.toFixed(2)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Payment Instructions & Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Bank wire details, check payable info, late payment terms..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 resize-none"
            />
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
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-xs px-4 py-2 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isEdit ? 'Save Changes' : 'Issue Invoice'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
