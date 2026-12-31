import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { X, LogOut, User, Building2, Mail, ShieldCheck } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { user, workspace, logout, isAuthenticated } = useAuth();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-6">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-lg">
            N
          </div>
          <span className="font-semibold text-lg text-white">Nexeta OS</span>
          <span className="ml-auto text-xs px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-medium">
            Appwrite Session
          </span>
        </div>

        {isAuthenticated && user ? (
          <div className="space-y-4">
            <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-sm">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm">{user.name || 'Service User'}</h3>
                  <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                    <Mail className="w-3 h-3 text-slate-500" />
                    <span>{user.email}</span>
                  </div>
                </div>
              </div>
            </div>

            {workspace && (
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                <div className="text-slate-400 font-medium uppercase tracking-wider text-[10px]">Active Tenant Workspace</div>
                <div className="flex items-center justify-between text-white">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-indigo-400" />
                    <span className="font-semibold">{workspace.name}</span>
                  </div>
                  <span className="bg-slate-800 px-2 py-0.5 rounded text-[10px] text-indigo-300">{workspace.business_type}</span>
                </div>
              </div>
            )}

            <button
              onClick={async () => {
                await logout();
                onClose();
              }}
              className="w-full bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium py-2.5 rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out of Session</span>
            </button>
          </div>
        ) : (
          <div className="text-center py-4">
            <User className="w-8 h-8 text-slate-500 mx-auto mb-2" />
            <p className="text-slate-400 text-sm">No active user session detected.</p>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Appwrite Cloud Backend Connected</span>
        </div>
      </div>
    </div>
  );
};
