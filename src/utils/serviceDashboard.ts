import type { DashboardSectionId } from '../config/serviceDashboard';

export const dashboardRecord = (value: unknown): Record<string, unknown> => value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
export function dashboardStats(id: DashboardSectionId, value: unknown): Record<string, unknown> {
  const data = dashboardRecord(value);
  if (id === 'inventory') return dashboardRecord(data.stats);
  if (id === 'jobsheets') {
    const stats = { ...dashboardRecord(data.summary) };
    if (Array.isArray(data.statusDistribution)) {
      for (const entry of data.statusDistribution) {
        const row = dashboardRecord(entry);
        const key = ({ PENDING: 'pending', IN_PROGRESS: 'inProgress', COMPLETED: 'completed' } as Record<string, string>)[String(row.status)];
        if (key) stats[key] = row.count;
      }
    }
    return stats;
  }
  return data;
}
export function dashboardRows(value: unknown, key?: string): Record<string, unknown>[] {
  const rows = key ? dashboardRecord(value)[key] : value;
  return Array.isArray(rows) ? rows.filter(row => row && typeof row === 'object') as Record<string, unknown>[] : [];
}
export function dashboardPath(id: string, path: string, branch: boolean) {
  if (id === 'jobsheets') return branch ? 'jobsheets' : 'job-sheets/monitor';
  if (id === 'products') return branch ? 'products' : 'stock/management';
  return path;
}
