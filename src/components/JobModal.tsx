import React, { useState, useEffect } from 'react';
import {
  X,
  Briefcase,
  Users,
  Wrench,
  UserCheck,
  Calendar,
  Clock,
  MapPin,
  FileText,
  DollarSign,
  Flag,
  Loader2,
} from 'lucide-react';
import { useCustomers } from '../hooks/useCustomers';
import { useServices } from '../hooks/useServices';
import { useTeam } from '../hooks/useTeam';
import type { JobDocument, CreateJobDTO, UpdateJobDTO, JobStatus, JobPriority } from '../types';

interface JobModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateJobDTO | UpdateJobDTO) => Promise<void>;
  initialData?: JobDocument | null;
}

export const JobModal: React.FC<JobModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const { customers } = useCustomers();
  const { services } = useServices();
  const { teamMembers } = useTeam();

  const [title, setTitle] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('09:00');
  const [status, setStatus] = useState<JobStatus>('scheduled');
  const [priority, setPriority] = useState<JobPriority>('medium');
  const [address, setAddress] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setCustomerId(initialData.customer_id || '');
      setServiceId(initialData.service_id || '');
      setAssignedTo(initialData.assigned_to || '');
      setStatus(initialData.status || 'scheduled');
      setPriority(initialData.priority || 'medium');
      setAddress(initialData.address || '');
      setTotalAmount(
        initialData.total_amount !== undefined && initialData.total_amount !== null
          ? String(initialData.total_amount)
          : ''
      );
      setNotes(initialData.notes || '');

      if (initialData.scheduled_at) {
        try {
          const d = new Date(initialData.scheduled_at);
          setScheduledDate(d.toISOString().slice(0, 10));
          setScheduledTime(d.toTimeString().slice(0, 5));
        } catch {
          const today = new Date().toISOString().slice(0, 10);
          setScheduledDate(today);
          setScheduledTime('09:00');
        }
      }
    } else {
      const today = new Date().toISOString().slice(0, 10);
      setTitle('');
      setCustomerId('');
      setServiceId('');
      setAssignedTo('');
      setScheduledDate(today);
      setScheduledTime('09:00');
      setStatus('scheduled');
      setPriority('medium');
      setAddress('');
      setTotalAmount('');
      setNotes('');
    }
    setError(null);
  }, [initialData, isOpen]);

  // When customer is selected in create mode, auto-fill address if empty
  const handleCustomerChange = (cId: string) => {
    setCustomerId(cId);
    if (!address && cId) {
      const selected = customers.find((c) => c.$id === cId);
      if (selected && selected.address) {
        setAddress(selected.address);
      }
    }
  };

  // When service is selected, auto-fill price if empty
  const handleServiceChange = (sId: string) => {
    setServiceId(sId);
    if (sId) {
      const selected = services.find((s) => s.$id === sId);
      if (selected) {
        if (!totalAmount && selected.price) {
          setTotalAmount(String(selected.price));
        }
        if (!title) {
          setTitle(selected.name);
        }
      }
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Job title is required.');
      return;
    }
    if (!customerId) {
      setError('Please select a customer.');
      return;
    }
    if (!scheduledDate) {
      setError('Scheduled date is required.');
      return;
    }

    const isoScheduledAt = new Date(`${scheduledDate}T${scheduledTime || '09:00'}:00`).toISOString();

    const selectedCustomer = customers.find((c) => c.$id === customerId);
    const selectedService = services.find((s) => s.$id === serviceId);
    const selectedStaff = teamMembers.find((m) => m.$id === assignedTo);

    setLoading(true);
    setError(null);

    try {
      const payload: CreateJobDTO | UpdateJobDTO = {
        title: title.trim(),
        customer_id: customerId,
        customer_name: selectedCustomer?.name,
        service_id: serviceId || undefined,
        service_name: selectedService?.name,
        assigned_to: assignedTo || undefined,
        assigned_name: selectedStaff?.name,
        scheduled_at: isoScheduledAt,
        status,
        priority,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
        total_amount: totalAmount ? parseFloat(totalAmount) : undefined,
      };

      await onSubmit(payload);
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to save job record.');
    } finally {
      setLoading(false);
    }
  };

  const isEdit = !!initialData;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative my-8">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">
              {isEdit ? 'Edit Service Job' : 'Schedule New Job'}
            </h2>
            <p className="text-xs text-slate-400">
              {isEdit ? 'Update job details, dispatch, and schedule' : 'Dispatch a job, assign technicians, and set date'}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Job Title / Scope <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <Briefcase className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Annual Heating System Maintenance"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Customer & Service Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Customer <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Users className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <select
                  required
                  value={customerId}
                  onChange={(e) => handleCustomerChange(e.target.value)}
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
                Catalog Service
              </label>
              <div className="relative">
                <Wrench className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <select
                  value={serviceId}
                  onChange={(e) => handleServiceChange(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">None / Custom Service</option>
                  {services.map((s) => (
                    <option key={s.$id} value={s.$id}>
                      {s.name} (${s.price})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Assigned Technician & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Assign Staff / Technician
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Unassigned</option>
                  {teamMembers.map((m) => (
                    <option key={m.$id} value={m.$id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Job Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as JobStatus)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="scheduled">Scheduled</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Scheduled Date, Time & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Date <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="date"
                  required
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Time
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Priority
              </label>
              <div className="relative">
                <Flag className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as JobPriority)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
          </div>

          {/* Job Address & Total Estimated Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Job / Service Address
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street address for dispatch"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Total / Amount ($)
              </label>
              <div className="relative">
                <DollarSign className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Field Notes / Work Instructions
            </label>
            <div className="relative">
              <FileText className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Access codes, specific problem descriptions, tools needed..."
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
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-xs px-4 py-2 rounded-xl flex items-center gap-2 transition-colors cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isEdit ? 'Save Changes' : 'Schedule Job'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
