import React, { useState } from 'react';
import { Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import type { InvoiceDocument } from '../types';

interface DeleteInvoiceDialogProps {
  invoice: InvoiceDocument | null;
  onClose: () => void;
  onConfirm: (invoiceId: string) => Promise<void>;
}

export const DeleteInvoiceDialog: React.FC<DeleteInvoiceDialogProps> = ({
  invoice,
  onClose,
  onConfirm,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!invoice) return null;

  const handleDelete = async () => {
    setLoading(true);
    setError(null);
    try {
      await onConfirm(invoice.$id);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete invoice.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 shadow-2xl relative">
        <div className="flex items-center gap-3 mb-4 text-rose-400">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-white text-base">Delete Invoice</h3>
            <p className="text-xs text-slate-400">Confirm permanent deletion</p>
          </div>
        </div>

        <p className="text-xs text-slate-300 mb-4">
          Are you sure you want to delete invoice <span className="font-semibold text-white">{invoice.invoice_number || invoice.$id.slice(0, 8)}</span> for {invoice.customer_name}? This cannot be undone.
        </p>

        {error && (
          <div className="mb-4 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={loading}
            className="bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-medium text-xs px-4 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            <span>Delete Invoice</span>
          </button>
        </div>
      </div>
    </div>
  );
};
