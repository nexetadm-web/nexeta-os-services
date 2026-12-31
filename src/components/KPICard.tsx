import React from 'react';
import { Users, Briefcase, Calendar, DollarSign, CreditCard, Sparkles, FileText } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: number | string;
  icon: 'customers' | 'activeJobs' | 'todaysJobs' | 'outstanding' | 'revenue' | 'leads' | 'quotes';
  subtitle?: string;
}

export const KPICard: React.FC<KPICardProps> = ({ title, value, icon, subtitle }) => {
  const renderIcon = () => {
    switch (icon) {
      case 'customers':
        return <Users className="w-5 h-5 text-indigo-400" />;
      case 'activeJobs':
        return <Briefcase className="w-5 h-5 text-emerald-400" />;
      case 'todaysJobs':
        return <Calendar className="w-5 h-5 text-amber-400" />;
      case 'outstanding':
        return <DollarSign className="w-5 h-5 text-sky-400" />;
      case 'revenue':
        return <CreditCard className="w-5 h-5 text-emerald-400" />;
      case 'leads':
        return <Sparkles className="w-5 h-5 text-purple-400" />;
      case 'quotes':
        return <FileText className="w-5 h-5 text-blue-400" />;
    }
  };

  return (
    <div className="bg-slate-800/80 border border-slate-700/60 rounded-xl p-5 shadow-sm hover:border-slate-600 transition-colors">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-400">{title}</span>
        <div className="p-2.5 bg-slate-700/50 rounded-lg border border-slate-600/40">
          {renderIcon()}
        </div>
      </div>
      <div className="mt-4">
        <div className="text-3xl font-semibold text-white tracking-tight">{value}</div>
        {subtitle && (
          <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
        )}
      </div>
    </div>
  );
};
