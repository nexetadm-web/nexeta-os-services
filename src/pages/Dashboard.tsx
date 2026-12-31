import React from 'react';
import { KPICard } from '../components/KPICard';
import { Activity, Clock, Shield, Building2, Loader2, Calendar, User, Briefcase, Receipt, CreditCard } from 'lucide-react';
import { useCustomers } from '../hooks/useCustomers';
import { useJobs } from '../hooks/useJobs';
import { useInvoices } from '../hooks/useInvoices';
import { usePayments } from '../hooks/usePayments';
import { useLeads } from '../hooks/useLeads';
import { useQuotes } from '../hooks/useQuotes';
import { useAuth } from '../hooks/useAuth';

export const DashboardPage: React.FC = () => {
  const { workspace } = useAuth();
  const { customerCount, loading: customersLoading } = useCustomers();
  const { jobs, loading: jobsLoading } = useJobs();
  const { invoices, totalOutstanding, loading: invoicesLoading } = useInvoices();
  const { totalCollected, loading: paymentsLoading } = usePayments();
  const { leadCount, loading: leadsLoading } = useLeads();
  const { quotes, loading: quotesLoading } = useQuotes();

  const isDataLoading = customersLoading || jobsLoading || invoicesLoading || paymentsLoading || leadsLoading || quotesLoading;

  // Real workspace-scoped metrics
  const activeJobs = jobs.filter((j) => j.status === 'scheduled' || j.status === 'in_progress').length;

  const todayKey = new Date().toISOString().slice(0, 10);
  const todaysJobs = jobs.filter((j) => {
    if (!j.scheduled_at) return false;
    try {
      return new Date(j.scheduled_at).toISOString().slice(0, 10) === todayKey;
    } catch {
      return false;
    }
  }).length;

  const pendingQuotes = quotes.filter((q) => q.status === 'draft' || q.status === 'sent').length;

  const formattedOutstanding = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(totalOutstanding || 0);

  const formattedCollected = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(totalCollected || 0);

  // Recent jobs activity (sorted newest first)
  const recentJobs = jobs.slice(0, 5);
  const recentInvoices = invoices.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Top Banner / Welcome */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-sm">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-xs font-medium mb-3">
            <Shield className="w-3.5 h-3.5" />
            <span>Multi-Tenant Architecture</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {workspace ? workspace.name : 'Service Business Command Center'}
          </h1>
          <p className="text-slate-400 text-sm mt-1 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-400 shrink-0" />
            <span>
              Real-time operational summary for <span className="text-slate-200 font-medium">{workspace?.business_type || 'Service'}</span> workspace tenant.
            </span>
          </p>
        </div>
      </div>

      {/* KPI Cards section */}
      <div>
        <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-3">
          Key Performance Indicators
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <KPICard
            title="Customers"
            value={customersLoading ? '...' : customerCount}
            icon="customers"
            subtitle="Registered clients"
          />
          <KPICard
            title="Active Jobs"
            value={jobsLoading ? '...' : activeJobs}
            icon="activeJobs"
            subtitle="In progress / queued"
          />
          <KPICard
            title="Today's Jobs"
            value={jobsLoading ? '...' : todaysJobs}
            icon="todaysJobs"
            subtitle="Scheduled today"
          />
          <KPICard
            title="Collected"
            value={paymentsLoading ? '...' : formattedCollected}
            icon="revenue"
            subtitle="Total cash collected"
          />
          <KPICard
            title="Outstanding"
            value={invoicesLoading ? '...' : formattedOutstanding}
            icon="outstanding"
            subtitle="Unpaid invoices"
          />
          <KPICard
            title="Open Leads"
            value={leadsLoading ? '...' : leadCount}
            icon="leads"
            subtitle={`${pendingQuotes} pending quote${pendingQuotes === 1 ? '' : 's'}`}
          />
        </div>
      </div>

      {/* Grid of Activity Overviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scheduled Jobs Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-semibold text-white">Recent Service Jobs</h3>
            </div>
            <span className="text-xs text-slate-500 font-mono">Live Sync</span>
          </div>

          {isDataLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mb-2" />
              <p className="text-xs text-slate-400">Loading workspace telemetry...</p>
            </div>
          ) : recentJobs.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500 mb-3">
                <Clock className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-medium text-slate-300">No recent jobs</h4>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Scheduled dispatch jobs will appear here as they are added to your calendar.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentJobs.map((job) => (
                <div
                  key={job.$id}
                  className="p-3.5 bg-slate-950/70 border border-slate-800/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-white">{job.title}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize ${
                          job.status === 'completed'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : job.status === 'in_progress'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                            : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                        }`}
                      >
                        {job.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <span className="flex items-center gap-1">
                        <User className="w-3 h-3 text-slate-500" />
                        {job.customer_name || 'Client'}
                      </span>
                      {job.assigned_name && (
                        <span className="flex items-center gap-1">
                          <Briefcase className="w-3 h-3 text-slate-500" />
                          {job.assigned_name}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-400 self-start sm:self-auto">
                    <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                    <span>
                      {job.scheduled_at
                        ? new Date(job.scheduled_at).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })
                        : 'Unscheduled'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Invoices & Billing Overview */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
            <div className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-indigo-400" />
              <h3 className="text-base font-semibold text-white">Recent Invoices</h3>
            </div>
            <span className="text-xs text-slate-500 font-mono">Live Sync</span>
          </div>

          {isDataLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mb-2" />
              <p className="text-xs text-slate-400">Loading invoice telemetry...</p>
            </div>
          ) : recentInvoices.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500 mb-3">
                <CreditCard className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-medium text-slate-300">No invoices generated</h4>
              <p className="text-xs text-slate-500 max-w-sm mt-1">
                Converted quotes and direct client invoices will be tracked here in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentInvoices.map((inv) => {
                const paid = inv.paid_amount !== undefined ? inv.paid_amount : (inv.amount_paid !== undefined ? inv.amount_paid : 0);
                const bal = inv.balance !== undefined ? inv.balance : Math.max(0, Math.round(((inv.total || 0) - paid) * 100) / 100);

                return (
                  <div
                    key={inv.$id}
                    className="p-3.5 bg-slate-950/70 border border-slate-800/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-700 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{inv.invoice_number}</span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize ${
                            inv.status === 'paid'
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : inv.status === 'partial'
                              ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              : 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400">
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3 text-slate-500" />
                          {inv.customer_name || 'Client'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:items-end text-xs">
                      <span className="font-bold text-white">${(inv.total || 0).toFixed(2)}</span>
                      <span className="text-[11px] text-slate-400">
                        Bal: <span className={bal > 0 ? 'text-amber-400 font-semibold' : 'text-emerald-400'}>${bal.toFixed(2)}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
