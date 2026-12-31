import React from 'react';
import { Clock, ArrowRight } from 'lucide-react';
import type { NavigationTab } from '../types';

interface PlaceholderPageProps {
  tabName: NavigationTab;
}

export const PlaceholderPage: React.FC<PlaceholderPageProps> = ({ tabName }) => {
  const formattedTitle = tabName.charAt(0).toUpperCase() + tabName.slice(1);

  const getSectionDescription = (name: NavigationTab) => {
    switch (name) {
      case 'leads':
        return 'Capture, qualify, and convert incoming service inquiries into active jobs.';
      case 'jobs':
        return 'Dispatch technicians, track job status, and log field notes.';
      case 'calendar':
        return 'Schedule field workers, manage service appointments, and view team availability.';
      case 'quotes':
        return 'Generate fast cost estimates and convert approved quotes into scheduled jobs.';
      case 'invoices':
        return 'Track billing, send automated payment reminders, and process receipts.';
      case 'team':
        return 'Manage field staff permissions, roles, and service dispatch assignments.';
      case 'reports':
        return 'Gain insight into revenue growth, team performance, and completion times.';
      case 'settings':
        return 'Configure organization settings, branding, Appwrite security, and integrations.';
      default:
        return 'This module is scheduled for future release.';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">{formattedTitle}</h1>
        <p className="text-slate-400 text-sm mt-0.5">{getSectionDescription(tabName)}</p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 flex flex-col items-center justify-center text-center min-h-[360px]">
        <div className="w-16 h-16 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-amber-400 mb-4">
          <Clock className="w-8 h-8" />
        </div>

        <span className="text-xs font-semibold px-3 py-1 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-full mb-3">
          Under Development
        </span>

        <h3 className="text-xl font-bold text-white tracking-tight mb-2">
          {formattedTitle} Module - Coming Soon
        </h3>

        <p className="text-slate-400 text-sm max-w-md mb-6">
          The {formattedTitle.toLowerCase()} feature is planned for the next implementation phase of Nexeta Service OS.
        </p>

        <div className="inline-flex items-center gap-2 text-xs text-slate-500 border border-slate-800 rounded-xl px-4 py-2 bg-slate-950">
          <span>Appwrite Schema & API ready</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </div>
      </div>
    </div>
  );
};
