import React, { useState } from 'react';
import {
  FileText,
  Plus,
  Search,
  User,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Receipt,
  Calendar,
} from 'lucide-react';
import { useQuotes } from '../hooks/useQuotes';
import { QuoteModal } from '../components/QuoteModal';
import { DeleteQuoteDialog } from '../components/DeleteQuoteDialog';
import type { QuoteDocument, CreateQuoteDTO, UpdateQuoteDTO, QuoteStatus } from '../types';

export const QuotesPage: React.FC = () => {
  const {
    quotes,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    addQuote,
    updateQuote,
    convertToInvoice,
    deleteQuote,
  } = useQuotes();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuote, setEditingQuote] = useState<QuoteDocument | null>(null);
  const [deletingQuote, setDeletingQuote] = useState<QuoteDocument | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [convertingId, setConvertingId] = useState<string | null>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  const handleOpenAddModal = () => {
    setEditingQuote(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (quote: QuoteDocument) => {
    setEditingQuote(quote);
    setIsModalOpen(true);
  };

  const handleSaveQuote = async (data: CreateQuoteDTO | UpdateQuoteDTO) => {
    if (editingQuote) {
      await updateQuote(editingQuote.$id, data as UpdateQuoteDTO);
      showFeedback('success', `Quote updated successfully.`);
    } else {
      await addQuote(data as CreateQuoteDTO);
      showFeedback('success', `Quote created successfully.`);
    }
  };

  const handleConvertToInvoice = async (quote: QuoteDocument) => {
    setConvertingId(quote.$id);
    try {
      const invoice = await convertToInvoice(quote.$id);
      showFeedback('success', `Quote converted into Invoice ${invoice.invoice_number}!`);
    } catch (err: any) {
      showFeedback('error', err?.message || 'Failed to convert quote.');
    } finally {
      setConvertingId(null);
    }
  };

  const handleDeleteConfirm = async (quoteId: string) => {
    await deleteQuote(quoteId);
    showFeedback('success', 'Quote deleted successfully.');
  };

  const getStatusBadge = (status: QuoteStatus) => {
    switch (status) {
      case 'draft':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
            Draft
          </span>
        );
      case 'sent':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            Sent
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Approved
          </span>
        );
      case 'converted':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            Converted
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            Rejected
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
          <h1 className="text-2xl font-bold text-white tracking-tight">Estimates & Quotes</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Prepare itemized pricing proposals, send to clients, and convert to invoices.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-indigo-600/20 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>+ Create Quote</span>
        </button>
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
              placeholder="Search quotes by number, customer, or notes..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <div className="w-full sm:w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
            >
              <option value="all">All Statuses</option>
              <option value="draft">Draft</option>
              <option value="sent">Sent</option>
              <option value="approved">Approved</option>
              <option value="converted">Converted</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-400 font-medium self-end md:self-auto">
          Showing <span className="text-white font-semibold">{quotes.length}</span> quote(s)
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[300px]">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
          <p className="text-sm text-slate-400">Loading quotes from Appwrite...</p>
        </div>
      ) : error ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
          <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
          <h3 className="text-base font-bold text-white mb-1">Quotes Connection Notice</h3>
          <p className="text-xs text-slate-400 max-w-md mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700"
          >
            Retry Connection
          </button>
        </div>
      ) : quotes.length === 0 ? (
        /* Empty State */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[360px]">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
            <FileText className="w-8 h-8" />
          </div>

          <h3 className="text-lg font-bold text-white tracking-tight mb-1">
            No estimates found
          </h3>
          <p className="text-slate-400 text-sm max-w-sm mb-6">
            {searchQuery || statusFilter !== 'all'
              ? 'No quotes match your filter criteria.'
              : 'Create your first pricing estimate and send it to a customer.'}
          </p>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Create Quote</span>
          </button>
        </div>
      ) : (
        /* Quotes Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {quotes.map((quote) => {
            let itemCount = 0;
            try {
              const parsed = typeof quote.line_items === 'string' ? JSON.parse(quote.line_items) : quote.line_items;
              itemCount = Array.isArray(parsed) ? parsed.length : 0;
            } catch {}

            return (
              <div
                key={quote.$id}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded-lg border border-indigo-500/20">
                        {quote.quote_number || `QT-${quote.$id.slice(0, 6)}`}
                      </span>
                      {getStatusBadge(quote.status)}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEditModal(quote)}
                        className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Edit Quote"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeletingQuote(quote)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Delete Quote"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mb-3">
                    <h3 className="font-bold text-white text-base leading-snug">
                      {quote.customer_name || 'Client Estimate'}
                    </h3>
                    <div className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-500" />
                      <span>{itemCount} itemized line item(s)</span>
                    </div>
                  </div>

                  {quote.valid_until && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-3">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      <span>Valid until: {new Date(quote.valid_until).toLocaleDateString()}</span>
                    </div>
                  )}

                  {quote.notes && (
                    <div className="p-2 bg-slate-950/60 border border-slate-800/80 rounded-xl text-[11px] text-slate-400 italic line-clamp-2 mb-3">
                      "{quote.notes}"
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Estimated Total</span>
                    <span className="text-emerald-400 font-bold text-base">{formatCurrency(quote.total)}</span>
                  </div>

                  {quote.status !== 'converted' ? (
                    <button
                      onClick={() => handleConvertToInvoice(quote)}
                      disabled={convertingId === quote.$id}
                      className="inline-flex items-center gap-1 text-xs font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 px-3 py-1.5 rounded-xl transition-all cursor-pointer"
                      title="Convert this quote into a billable invoice"
                    >
                      {convertingId === quote.$id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Receipt className="w-3.5 h-3.5 text-indigo-400" />
                      )}
                      <span>Convert to Invoice</span>
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-indigo-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Invoiced</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quote Modal */}
      <QuoteModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveQuote}
        initialData={editingQuote}
      />

      {/* Delete Dialog */}
      <DeleteQuoteDialog
        quote={deletingQuote}
        onClose={() => setDeletingQuote(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};
