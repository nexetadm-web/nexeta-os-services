import React, { useState } from 'react';
import {
  Briefcase,
  Plus,
  Search,
  Calendar,
  Clock,
  User,
  Wrench,
  MapPin,
  DollarSign,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useJobs } from '../hooks/useJobs';
import { JobModal } from '../components/JobModal';
import { DeleteJobDialog } from '../components/DeleteJobDialog';
import type { JobDocument, CreateJobDTO, UpdateJobDTO, JobStatus, JobPriority } from '../types';

export const JobsPage: React.FC = () => {
  const {
    jobs,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    addJob,
    updateJob,
    deleteJob,
  } = useJobs();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobDocument | null>(null);
  const [deletingJob, setDeletingJob] = useState<JobDocument | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  const handleOpenAddModal = () => {
    setEditingJob(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (job: JobDocument) => {
    setEditingJob(job);
    setIsModalOpen(true);
  };

  const handleSaveJob = async (data: CreateJobDTO | UpdateJobDTO) => {
    if (editingJob) {
      await updateJob(editingJob.$id, data as UpdateJobDTO);
      showFeedback('success', `Job "${data.title || editingJob.title}" updated successfully.`);
    } else {
      await addJob(data as CreateJobDTO);
      showFeedback('success', `Job "${data.title}" scheduled successfully.`);
    }
  };

  const handleDeleteConfirm = async (jobId: string) => {
    await deleteJob(jobId);
    showFeedback('success', 'Job deleted successfully.');
  };

  const getStatusBadge = (status: JobStatus) => {
    switch (status) {
      case 'scheduled':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            Scheduled
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            In Progress
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            Completed
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
            Cancelled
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

  const getPriorityBadge = (priority?: JobPriority) => {
    switch (priority) {
      case 'urgent':
        return <span className="text-[11px] font-semibold text-rose-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>Urgent</span>;
      case 'high':
        return <span className="text-[11px] font-semibold text-amber-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>High</span>;
      case 'medium':
        return <span className="text-[11px] font-medium text-yellow-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-yellow-500"></span>Medium</span>;
      case 'low':
        return <span className="text-[11px] font-medium text-slate-400 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span>Low</span>;
      default:
        return null;
    }
  };

  const formatScheduledDate = (isoString?: string) => {
    if (!isoString) return 'Unscheduled';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return isoString;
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
          <h1 className="text-2xl font-bold text-white tracking-tight">Service Jobs</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Track active service orders, scheduled appointments, and technician dispatches.
          </p>
        </div>

        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-indigo-600/20 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>+ Schedule Job</span>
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
              placeholder="Search jobs by title, customer, staff, or notes..."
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
              <option value="scheduled">Scheduled</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-400 font-medium self-end md:self-auto">
          Showing <span className="text-white font-semibold">{jobs.length}</span> job(s)
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[300px]">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
          <p className="text-sm text-slate-400">Loading jobs from Appwrite...</p>
        </div>
      ) : error ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
          <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
          <h3 className="text-base font-bold text-white mb-1">Jobs Connection Notice</h3>
          <p className="text-xs text-slate-400 max-w-md mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700"
          >
            Retry Connection
          </button>
        </div>
      ) : jobs.length === 0 ? (
        /* Empty State */
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[360px]">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
            <Briefcase className="w-8 h-8" />
          </div>

          <h3 className="text-lg font-bold text-white tracking-tight mb-1">
            No jobs found
          </h3>
          <p className="text-slate-400 text-sm max-w-sm mb-6">
            {searchQuery || statusFilter !== 'all'
              ? 'No jobs match your current filter selection.'
              : 'Dispatch your first service job, assign a technician, and track progress.'}
          </p>

          <button
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition-colors shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Schedule Job</span>
          </button>
        </div>
      ) : (
        /* Jobs Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {jobs.map((job) => (
            <div
              key={job.$id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 shadow-sm transition-all flex flex-col justify-between"
            >
              <div>
                {/* Header: Status, Priority, Action buttons */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {getStatusBadge(job.status)}
                    {getPriorityBadge(job.priority)}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditModal(job)}
                      className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Edit Job"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeletingJob(job)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                      title="Delete Job"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Job Title & Customer */}
                <div className="mb-3">
                  <h3 className="font-bold text-white text-base leading-snug">{job.title}</h3>
                  <div className="text-xs text-indigo-400 font-medium mt-0.5 flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>Customer: <span className="text-slate-200">{job.customer_name || 'Assigned Client'}</span></span>
                  </div>
                </div>

                {/* Scheduled Date/Time Badge */}
                <div className="flex items-center gap-2 text-xs text-slate-300 bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 mb-3">
                  <Calendar className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span className="font-medium">{formatScheduledDate(job.scheduled_at)}</span>
                </div>

                {/* Details: Tech, Service, Address */}
                <div className="space-y-1.5 text-xs text-slate-300">
                  {job.service_name && (
                    <div className="flex items-center gap-2">
                      <Wrench className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="text-slate-400">Service: <span className="text-slate-200 font-medium">{job.service_name}</span></span>
                    </div>
                  )}

                  {job.assigned_name && (
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="text-slate-400">Assigned: <span className="text-indigo-300 font-medium">{job.assigned_name}</span></span>
                    </div>
                  )}

                  {job.address && (
                    <div className="flex items-center gap-2 truncate">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="truncate text-slate-400">{job.address}</span>
                    </div>
                  )}

                  {job.notes && (
                    <div className="mt-2 p-2 bg-slate-950/60 border border-slate-800/80 rounded-xl text-[11px] text-slate-400 italic line-clamp-2">
                      "{job.notes}"
                    </div>
                  )}
                </div>
              </div>

              {/* Footer: Amount & ID */}
              <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                {job.total_amount !== undefined && job.total_amount !== null ? (
                  <div className="flex items-center gap-0.5 text-emerald-400 font-semibold">
                    <DollarSign className="w-3.5 h-3.5" />
                    <span>{formatCurrency(job.total_amount)}</span>
                  </div>
                ) : (
                  <span className="text-slate-500 text-[10px]">No estimate</span>
                )}
                <span className="font-mono text-slate-500 text-[10px]">ID: {job.$id.slice(0, 8)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Job Modal */}
      <JobModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveJob}
        initialData={editingJob}
      />

      {/* Delete Dialog */}
      <DeleteJobDialog
        job={deletingJob}
        onClose={() => setDeletingJob(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
};
