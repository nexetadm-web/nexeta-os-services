import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  Search,
  Database,
  Building2,
  Users,
  Sparkles,
  Briefcase,
  FileText,
  Receipt,
  Loader2,
  X,
} from 'lucide-react';
import type { NavigationTab } from '../types';
import { useAuth } from '../hooks/useAuth';
import { searchService, type GlobalSearchResults } from '../services/searchService';

interface HeaderProps {
  onOpenSidebar: () => void;
  onOpenAuth: () => void;
  activeTab: NavigationTab;
  onNavigateToTab?: (tab: NavigationTab) => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSidebar,
  onOpenAuth,
  activeTab,
  onNavigateToTab,
}) => {
  const { user, workspace, isAuthenticated } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<GlobalSearchResults | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const results = await searchService.globalSearch(searchQuery);
        setSearchResults(results);
        setIsDropdownOpen(true);
      } catch (err) {
        console.error('Global search error:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectResult = (tab: NavigationTab) => {
    if (onNavigateToTab) {
      onNavigateToTab(tab);
    }
    setIsDropdownOpen(false);
    setSearchQuery('');
  };

  const hasAnyResults = searchResults && (
    searchResults.customers.length > 0 ||
    searchResults.leads.length > 0 ||
    searchResults.jobs.length > 0 ||
    searchResults.quotes.length > 0 ||
    searchResults.invoices.length > 0
  );

  const getTabTitle = () => {
    return activeTab.charAt(0).toUpperCase() + activeTab.slice(1);
  };

  const userInitial = user?.name ? user.name.charAt(0).toUpperCase() : user?.email ? user.email.charAt(0).toUpperCase() : 'N';

  return (
    <header className="h-16 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenSidebar}
          className="lg:hidden text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800"
          aria-label="Open sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:block">
          <h2 className="text-base font-semibold text-white tracking-tight">
            {getTabTitle()}
          </h2>
        </div>
      </div>

      {/* Global Search Bar */}
      <div ref={searchContainerRef} className="flex-1 max-w-md mx-4 hidden md:block relative">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => {
              if (searchResults) setIsDropdownOpen(true);
            }}
            placeholder="Search leads, customers, jobs, quotes, invoices..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-9 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
          />
          {isSearching ? (
            <Loader2 className="w-4 h-4 animate-spin absolute right-3 top-2.5 text-slate-500" />
          ) : searchQuery ? (
            <button
              onClick={() => {
                setSearchQuery('');
                setSearchResults(null);
                setIsDropdownOpen(false);
              }}
              className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>

        {/* Search Results Dropdown */}
        {isDropdownOpen && searchQuery.trim().length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden max-h-96 overflow-y-auto z-50">
            {isSearching ? (
              <div className="p-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                <span>Searching workspace...</span>
              </div>
            ) : !hasAnyResults ? (
              <div className="p-4 text-center text-xs text-slate-500">
                No matching records found for "{searchQuery}"
              </div>
            ) : (
              <div className="divide-y divide-slate-800/60 py-1">
                {/* Customers */}
                {searchResults?.customers && searchResults.customers.length > 0 && (
                  <div className="p-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-2 py-1 flex items-center gap-1.5">
                      <Users className="w-3 h-3 text-indigo-400" />
                      <span>Customers ({searchResults.customers.length})</span>
                    </div>
                    {searchResults.customers.map((c) => (
                      <button
                        key={c.$id}
                        onClick={() => handleSelectResult('customers')}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-800/80 transition-colors flex items-center justify-between text-xs group"
                      >
                        <div className="truncate">
                          <span className="font-medium text-slate-200 group-hover:text-white">{c.name}</span>
                          {c.email && <span className="text-[11px] text-slate-500 ml-2">({c.email})</span>}
                        </div>
                        <span className="text-[10px] text-indigo-400 font-mono shrink-0">Open</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Leads */}
                {searchResults?.leads && searchResults.leads.length > 0 && (
                  <div className="p-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-2 py-1 flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span>Leads ({searchResults.leads.length})</span>
                    </div>
                    {searchResults.leads.map((l) => (
                      <button
                        key={l.$id}
                        onClick={() => handleSelectResult('leads')}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-800/80 transition-colors flex items-center justify-between text-xs group"
                      >
                        <div className="truncate">
                          <span className="font-medium text-slate-200 group-hover:text-white">{l.title || l.customer_name}</span>
                          {l.status && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 ml-2 uppercase">
                              {l.status}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-amber-400 font-mono shrink-0">Open</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Jobs */}
                {searchResults?.jobs && searchResults.jobs.length > 0 && (
                  <div className="p-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-2 py-1 flex items-center gap-1.5">
                      <Briefcase className="w-3 h-3 text-blue-400" />
                      <span>Jobs ({searchResults.jobs.length})</span>
                    </div>
                    {searchResults.jobs.map((j) => (
                      <button
                        key={j.$id}
                        onClick={() => handleSelectResult('jobs')}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-800/80 transition-colors flex items-center justify-between text-xs group"
                      >
                        <div className="truncate">
                          <span className="font-medium text-slate-200 group-hover:text-white">{j.title}</span>
                          {j.customer_name && (
                            <span className="text-[11px] text-slate-500 ml-2">({j.customer_name})</span>
                          )}
                        </div>
                        <span className="text-[10px] text-blue-400 font-mono shrink-0">Open</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Quotes */}
                {searchResults?.quotes && searchResults.quotes.length > 0 && (
                  <div className="p-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-2 py-1 flex items-center gap-1.5">
                      <FileText className="w-3 h-3 text-violet-400" />
                      <span>Quotes ({searchResults.quotes.length})</span>
                    </div>
                    {searchResults.quotes.map((q) => (
                      <button
                        key={q.$id}
                        onClick={() => handleSelectResult('quotes')}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-800/80 transition-colors flex items-center justify-between text-xs group"
                      >
                        <div className="truncate">
                          <span className="font-medium text-slate-200 group-hover:text-white">Quote #{q.quote_number}</span>
                          <span className="text-[11px] text-slate-500 ml-2">${Number(q.total || 0).toLocaleString()}</span>
                        </div>
                        <span className="text-[10px] text-violet-400 font-mono shrink-0">Open</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Invoices */}
                {searchResults?.invoices && searchResults.invoices.length > 0 && (
                  <div className="p-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-2 py-1 flex items-center gap-1.5">
                      <Receipt className="w-3 h-3 text-emerald-400" />
                      <span>Invoices ({searchResults.invoices.length})</span>
                    </div>
                    {searchResults.invoices.map((inv) => (
                      <button
                        key={inv.$id}
                        onClick={() => handleSelectResult('invoices')}
                        className="w-full text-left px-2 py-1.5 rounded-lg hover:bg-slate-800/80 transition-colors flex items-center justify-between text-xs group"
                      >
                        <div className="truncate">
                          <span className="font-medium text-slate-200 group-hover:text-white">Invoice #{inv.invoice_number}</span>
                          <span className="text-[11px] text-slate-500 ml-2">${Number(inv.total || 0).toLocaleString()}</span>
                        </div>
                        <span className="text-[10px] text-emerald-400 font-mono shrink-0">Open</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Actions & User State */}
      <div className="flex items-center gap-3">
        {workspace && (
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-lg text-xs text-indigo-300 font-medium">
            <Building2 className="w-3.5 h-3.5 text-indigo-400" />
            <span className="max-w-[120px] truncate">{workspace.name}</span>
          </div>
        )}

        {/* Appwrite status indicator */}
        <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 bg-slate-800/80 border border-slate-700/50 rounded-lg text-[11px] text-slate-300">
          <Database className="w-3.5 h-3.5 text-emerald-400" />
          <span>Appwrite Cloud</span>
        </div>

        {/* User profile / session trigger */}
        <button
          onClick={onOpenAuth}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-medium px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
        >
          <div className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-bold text-white">
            {userInitial}
          </div>
          <span className="hidden sm:inline font-semibold">
            {isAuthenticated ? user?.name || user?.email : 'Account'}
          </span>
        </button>
      </div>
    </header>
  );
};
