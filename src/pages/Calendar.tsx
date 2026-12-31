import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  User,
  MapPin,
  Briefcase,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { useJobs } from '../hooks/useJobs';
import { JobModal } from '../components/JobModal';
import type { JobDocument, CreateJobDTO, UpdateJobDTO } from '../types';

export const CalendarPage: React.FC = () => {
  const { jobs, loading, error, addJob, updateJob } = useJobs();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobDocument | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback(null);
    }, 4000);
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDate(now);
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
      showFeedback('success', `Job "${data.title || editingJob.title}" updated.`);
    } else {
      await addJob(data as CreateJobDTO);
      showFeedback('success', `Job "${data.title}" scheduled.`);
    }
  };

  // Calendar month days calculation
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  // Map jobs to day strings (YYYY-MM-DD)
  const getJobDateKey = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    } catch {
      return '';
    }
  };

  const selectedDateKey = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
  const todayKey = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;

  const selectedDateJobs = jobs.filter((j) => getJobDateKey(j.scheduled_at) === selectedDateKey);

  // Group jobs by date key
  const jobsByDate = jobs.reduce<Record<string, JobDocument[]>>((acc, job) => {
    const key = getJobDateKey(job.scheduled_at);
    if (!key) return acc;
    if (!acc[key]) acc[key] = [];
    acc[key].push(job);
    return acc;
  }, {});

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'in_progress':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'completed':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      default:
        return 'bg-slate-800 text-slate-400 border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Dispatch Calendar</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            Schedule appointments, view staff assignments, and dispatch service jobs.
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

      {/* Calendar & Agenda Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Month Grid */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm">
          {/* Month Navigation Toolbar */}
          <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <CalendarIcon className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-bold text-white">
                {monthNames[month]} {year}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleToday}
                className="text-xs font-medium text-slate-300 hover:text-white px-3 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 transition-colors"
              >
                Today
              </button>
              <div className="flex items-center border border-slate-800 rounded-lg overflow-hidden">
                <button
                  onClick={handlePrevMonth}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  aria-label="Previous Month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNextMonth}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                  aria-label="Next Month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <span key={d} className="text-xs font-semibold text-slate-500 uppercase tracking-wider py-1">
                {d}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {/* Prev month fill */}
            {Array.from({ length: firstDayIndex }).map((_, idx) => {
              const dayNum = daysInPrevMonth - firstDayIndex + idx + 1;
              return (
                <div
                  key={`prev-${idx}`}
                  className="min-h-[72px] sm:min-h-[88px] p-1.5 rounded-xl border border-slate-900 bg-slate-950/30 text-slate-600 text-xs flex flex-col justify-between"
                >
                  <span>{dayNum}</span>
                </div>
              );
            })}

            {/* Current month days */}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const dayNum = idx + 1;
              const dateObj = new Date(year, month, dayNum);
              const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const isSelected = dateKey === selectedDateKey;
              const isToday = dateKey === todayKey;
              const dayJobs = jobsByDate[dateKey] || [];

              return (
                <div
                  key={`current-${dayNum}`}
                  onClick={() => setSelectedDate(dateObj)}
                  className={`min-h-[72px] sm:min-h-[88px] p-1.5 rounded-xl border text-xs cursor-pointer transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-500/10 shadow-sm'
                      : isToday
                      ? 'border-indigo-500/40 bg-slate-950'
                      : 'border-slate-800/80 bg-slate-950 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-semibold text-xs ${
                        isToday
                          ? 'bg-indigo-600 text-white'
                          : isSelected
                          ? 'text-indigo-400 font-bold'
                          : 'text-slate-300'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {dayJobs.length > 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30">
                        {dayJobs.length}
                      </span>
                    )}
                  </div>

                  {/* Day Job Chips Preview */}
                  <div className="space-y-1 mt-1 overflow-hidden">
                    {dayJobs.slice(0, 2).map((j) => (
                      <div
                        key={j.$id}
                        className={`truncate text-[10px] px-1 py-0.5 rounded border font-medium ${getStatusColor(
                          j.status
                        )}`}
                      >
                        {j.title}
                      </div>
                    ))}
                    {dayJobs.length > 2 && (
                      <div className="text-[9px] text-slate-500 text-center font-medium">
                        +{dayJobs.length - 2} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Day Agenda */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
            <div>
              <h3 className="text-base font-bold text-white">Daily Agenda</h3>
              <p className="text-xs text-indigo-400 font-medium mt-0.5">
                {selectedDate.toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </p>
            </div>

            <button
              onClick={handleOpenAddModal}
              className="text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-white px-2.5 py-1.5 rounded-lg border border-slate-700 transition-colors flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 text-indigo-400" />
              <span>Add</span>
            </button>
          </div>

          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mb-2" />
              <p className="text-xs text-slate-400">Loading schedule...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {error}
            </div>
          ) : selectedDateJobs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center border border-dashed border-slate-800 rounded-xl">
              <Clock className="w-8 h-8 text-slate-600 mb-2" />
              <h4 className="text-xs font-semibold text-slate-300">No appointments scheduled</h4>
              <p className="text-[11px] text-slate-500 mt-1 max-w-[200px]">
                No jobs are assigned or scheduled for this date.
              </p>
              <button
                onClick={handleOpenAddModal}
                className="mt-4 text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                + Schedule for this day
              </button>
            </div>
          ) : (
            <div className="space-y-3 flex-1 overflow-y-auto">
              {selectedDateJobs.map((j) => {
                let timeStr = 'All Day';
                if (j.scheduled_at) {
                  try {
                    timeStr = new Date(j.scheduled_at).toLocaleTimeString(undefined, {
                      hour: 'numeric',
                      minute: '2-digit',
                    });
                  } catch {}
                }

                return (
                  <div
                    key={j.$id}
                    onClick={() => handleOpenEditModal(j)}
                    className="p-3.5 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl cursor-pointer transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white line-clamp-1">{j.title}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize shrink-0 ${getStatusColor(
                          j.status
                        )}`}
                      >
                        {j.status.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="space-y-1 text-xs text-slate-400">
                      <div className="flex items-center gap-1.5 text-indigo-300 font-medium">
                        <Clock className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                        <span>{timeStr}</span>
                      </div>

                      <div className="flex items-center gap-1.5 truncate">
                        <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="text-slate-300 truncate">{j.customer_name || 'Client'}</span>
                      </div>

                      {j.assigned_name && (
                        <div className="flex items-center gap-1.5 truncate text-[11px]">
                          <Briefcase className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="text-slate-400">Tech: {j.assigned_name}</span>
                        </div>
                      )}

                      {j.address && (
                        <div className="flex items-center gap-1.5 truncate text-[11px]">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate">{j.address}</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Job Modal */}
      <JobModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSaveJob}
        initialData={editingJob}
      />
    </div>
  );
};
