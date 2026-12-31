import React, { useState, useEffect } from 'react';
import {
  X,
  Phone,
  Mail,
  MapPin,
  Briefcase,
  FileText,
  Receipt,
  Loader2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { customerService } from '../services/customerService';
import type { CustomerDocument } from '../types';

interface CustomerDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerDocument | null;
  onNavigateToTab?: (tab: 'jobs' | 'quotes' | 'invoices') => void;
}

export const CustomerDetailModal: React.FC<CustomerDetailModalProps> = ({
  isOpen,
  onClose,
  customer,
  onNavigateToTab,
}) => {
  const [activeTab, setActiveTab] = useState<'jobs' | 'quotes' | 'invoices'>('jobs');
  const [activity, setActivity] = useState<{ jobs: any[]; quotes: any[]; invoices: any[] }>({
    jobs: [],
    quotes: [],
    invoices: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (customer && isOpen) {
      setLoading(true);
      setError(null);
      customerService
        .getCustomerActivity(customer.$id)
        .then((res) => {
          setActivity(res || { jobs: [], quotes: [], invoices: [] });
        })
        .catch((err) => {
          setError(err?.message || 'Failed to fetch customer activity.');
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [customer, isOpen]);

  if (!isOpen || !customer) return null;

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

        {/* Customer Header */}
        <div className="flex items-start gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-lg shrink-0">
            {customer.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{customer.name}</h2>
            <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 flex-wrap">
              {customer.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  {customer.phone}
                </span>
              )}
              {customer.email && (
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-500" />
                  {customer.email}
                </span>
              )}
              {customer.address && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-500" />
                  {customer.address}
                </span>
              )}
            </div>
            {customer.notes && (
              <p className="text-xs text-slate-400 mt-2 bg-slate-950/60 p-2 rounded-lg border border-slate-800/80 italic">
                "{customer.notes}"
              </p>
            )}
          </div>
        </div>

        {/* Sub-tabs for Linked Records */}
        <div className="flex items-center gap-2 border-b border-slate-800 mb-4 pb-2">
          <button
            onClick={() => setActiveTab('jobs')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'jobs'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>Jobs ({activity.jobs.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('quotes')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'quotes'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Quotes ({activity.quotes.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('invoices')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'invoices'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Invoices ({activity.invoices.length})</span>
          </button>
        </div>

        {/* Content Body */}
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mb-2" />
            <p className="text-xs text-slate-400">Loading linked records...</p>
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
            {activeTab === 'jobs' && (
              activity.jobs.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No service jobs linked to this customer yet.
                </div>
              ) : (
                activity.jobs.map((j) => (
                  <div
                    key={j.$id}
                    className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{j.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                        <span>{j.scheduled_at ? new Date(j.scheduled_at).toLocaleDateString() : 'Unscheduled'}</span>
                        <span className="capitalize px-2 py-0.2 rounded-full border text-[10px] bg-slate-800 text-slate-300 border-slate-700">
                          {j.status}
                        </span>
                      </div>
                    </div>
                    {onNavigateToTab && (
                      <button
                        onClick={() => {
                          onClose();
                          onNavigateToTab('jobs');
                        }}
                        className="text-indigo-400 hover:text-indigo-300 p-1 flex items-center gap-1 text-[11px]"
                      >
                        <span>View</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))
              )
            )}

            {activeTab === 'quotes' && (
              activity.quotes.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No quotes or estimates issued for this customer yet.
                </div>
              ) : (
                activity.quotes.map((q) => (
                  <div
                    key={q.$id}
                    className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{q.quote_number}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                        <span>Total: ${(q.total || 0).toFixed(2)}</span>
                        <span className="capitalize px-2 py-0.2 rounded-full border text-[10px] bg-blue-500/10 text-blue-400 border-blue-500/20">
                          {q.status}
                        </span>
                      </div>
                    </div>
                    {onNavigateToTab && (
                      <button
                        onClick={() => {
                          onClose();
                          onNavigateToTab('quotes');
                        }}
                        className="text-indigo-400 hover:text-indigo-300 p-1 flex items-center gap-1 text-[11px]"
                      >
                        <span>View</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))
              )
            )}

            {activeTab === 'invoices' && (
              activity.invoices.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No invoices billed to this customer yet.
                </div>
              ) : (
                activity.invoices.map((inv) => (
                  <div
                    key={inv.$id}
                    className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{inv.invoice_number}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                        <span>Total: ${(inv.total || 0).toFixed(2)}</span>
                        {(() => {
                          const paid = inv.paid_amount !== undefined ? inv.paid_amount : (inv.amount_paid !== undefined ? inv.amount_paid : 0);
                          const bal = inv.balance !== undefined ? inv.balance : Math.max(0, Math.round(((inv.total || 0) - paid) * 100) / 100);
                          return (
                            <span>Bal: <span className={bal > 0 ? 'text-amber-400' : 'text-emerald-400'}>${bal.toFixed(2)}</span></span>
                          );
                        })()}
                        <span className="capitalize px-2 py-0.2 rounded-full border text-[10px] bg-slate-800 text-slate-300 border-slate-700">
                          {inv.status}
                        </span>
                      </div>
                    </div>
                    {onNavigateToTab && (
                      <button
                        onClick={() => {
                          onClose();
                          onNavigateToTab('invoices');
                        }}
                        className="text-indigo-400 hover:text-indigo-300 p-1 flex items-center gap-1 text-[11px]"
                      >
                        <span>View</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))
              )
            )}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
