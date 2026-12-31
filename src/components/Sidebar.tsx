import React from 'react';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Calendar,
  FileText,
  Receipt,
  UserCheck,
  BarChart3,
  Settings,
  X,
  Building2,
  Sparkles,
  LogOut,
  Wrench,
  CreditCard,
} from 'lucide-react';
import type { NavigationTab } from '../types';
import { useAuth } from '../hooks/useAuth';

interface SidebarProps {
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isOpen,
  onClose
}) => {
  const { workspace, user, logout } = useAuth();

  const navItems: { id: NavigationTab; label: string; icon: React.ReactNode; isImplemented?: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />, isImplemented: true },
    { id: 'leads', label: 'Leads', icon: <Sparkles className="w-4 h-4" />, isImplemented: true },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" />, isImplemented: true },
    { id: 'services', label: 'Services', icon: <Wrench className="w-4 h-4" />, isImplemented: true },
    { id: 'team', label: 'Team', icon: <UserCheck className="w-4 h-4" />, isImplemented: true },
    { id: 'jobs', label: 'Jobs', icon: <Briefcase className="w-4 h-4" />, isImplemented: true },
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="w-4 h-4" />, isImplemented: true },
    { id: 'quotes', label: 'Quotes', icon: <FileText className="w-4 h-4" />, isImplemented: true },
    { id: 'invoices', label: 'Invoices', icon: <Receipt className="w-4 h-4" />, isImplemented: true },
    { id: 'payments', label: 'Payments', icon: <CreditCard className="w-4 h-4" />, isImplemented: true },
    { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" />, isImplemented: true },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 left-0 z-50 h-full w-64 bg-slate-900 border-r border-slate-800 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:static lg:z-auto flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header / Brand */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-extrabold text-lg shadow-md shadow-indigo-600/30">
              N
            </div>
            <div>
              <h1 className="font-bold text-white tracking-tight leading-none text-base">Nexeta OS</h1>
              <p className="text-[10px] text-slate-400 mt-0.5 font-medium uppercase tracking-wider">Service Management</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-slate-400 hover:text-white p-1 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace selector / Multi-tenant badge */}
        <div className="p-4 border-b border-slate-800/60">
          <div className="flex items-center justify-between p-2.5 bg-slate-950/60 border border-slate-800 rounded-xl">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="p-1.5 bg-indigo-600/20 rounded-md text-indigo-400 shrink-0 border border-indigo-500/30">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="truncate">
                <div className="text-xs font-semibold text-white truncate">
                  {workspace?.name || 'Default Workspace'}
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {workspace?.business_type || 'Appwrite Tenant'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600/15 text-indigo-400 border border-indigo-500/20'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={isActive ? 'text-indigo-400' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
                {!item.isImplemented && (
                  <span className="text-[10px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded font-mono">
                    Soon
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer info & Logout */}
        <div className="p-4 border-t border-slate-800 text-xs text-slate-400 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-300 truncate">{user?.email}</span>
            <button
              onClick={logout}
              title="Sign Out"
              className="text-slate-400 hover:text-rose-400 p-1 rounded transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>Nexeta v0.1 MVP</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" title="Appwrite Connected"></span>
          </div>
        </div>
      </aside>
    </>
  );
};
