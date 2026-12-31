import React, { useState } from 'react';
import { Header } from '../components/Header';
import { Sidebar } from '../components/Sidebar';
import { AuthModal } from '../components/AuthModal';
import { AuthScreen } from '../components/AuthScreen';
import { WorkspaceOnboarding } from '../components/WorkspaceOnboarding';
import { useAuth } from '../hooks/useAuth';
import type { NavigationTab } from '../types';
import { DashboardPage } from '../pages/Dashboard';
import { CustomersPage } from '../pages/Customers';
import { LeadsPage } from '../pages/Leads';
import { ServicesPage } from '../pages/Services';
import { TeamPage } from '../pages/Team';
import { JobsPage } from '../pages/Jobs';
import { CalendarPage } from '../pages/Calendar';
import { QuotesPage } from '../pages/Quotes';
import { InvoicesPage } from '../pages/Invoices';
import { PaymentsPage } from '../pages/Payments';
import { SettingsPage } from '../pages/Settings';
import { PlaceholderPage } from '../pages/PlaceholderPage';
import { Loader2 } from 'lucide-react';

export const AppLayout: React.FC = () => {
  const { loading, isAuthenticated, hasWorkspace } = useAuth();
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  // 1. Loading state during session check
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-center">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <h2 className="text-white font-bold text-base">Nexeta Service OS</h2>
        <p className="text-xs text-slate-400 mt-1">Initializing Appwrite Cloud session...</p>
      </div>
    );
  }

  // 2. Unauthenticated state -> Show Auth Screen
  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  // 3. Authenticated but no Workspace -> Show Workspace Onboarding
  if (!hasWorkspace) {
    return <WorkspaceOnboarding />;
  }

  // 4. Authenticated & Workspace Ready -> Render Main App Shell
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardPage />;
      case 'leads':
        return <LeadsPage />;
      case 'customers':
        return <CustomersPage onNavigateToTab={(tab) => setActiveTab(tab)} />;
      case 'services':
        return <ServicesPage />;
      case 'team':
        return <TeamPage />;
      case 'jobs':
        return <JobsPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'quotes':
        return <QuotesPage />;
      case 'invoices':
        return <InvoicesPage onRecordPayment={() => setActiveTab('payments')} />;
      case 'payments':
        return <PaymentsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <PlaceholderPage tabName={activeTab} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col lg:flex-row font-sans">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <Header
          activeTab={activeTab}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onOpenAuth={() => setIsAuthOpen(true)}
          onNavigateToTab={(tab) => setActiveTab(tab)}
        />

        {/* Page View Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {renderContent()}
        </main>
      </div>

      {/* Auth Modal (Session details & profile) */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
      />
    </div>
  );
};
