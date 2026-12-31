export type NavigationTab =
  | 'dashboard'
  | 'leads'
  | 'customers'
  | 'services'
  | 'jobs'
  | 'calendar'
  | 'quotes'
  | 'invoices'
  | 'payments'
  | 'team'
  | 'reports'
  | 'settings';

export interface SidebarItem {
  id: NavigationTab;
  label: string;
  iconName: string;
}

export interface KPICardProps {
  title: string;
  value: number | string;
  iconName?: string;
  change?: string;
  trend?: 'up' | 'down' | 'neutral';
}

export * from './auth';
export * from './workspace';
export * from './customer';
export * from './lead';
export * from './service';
export * from './team';
export * from './job';
export * from './quote';
export * from './invoice';
export * from './payment';

