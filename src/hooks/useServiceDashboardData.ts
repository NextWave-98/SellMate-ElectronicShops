import { useCallback, useEffect, useRef, useState } from 'react';
import useFetch from './useFetch';
import type { DashboardResource } from '../config/serviceDashboard';

export interface DashboardResult { data?: unknown; error?: string }
interface DashboardState { scope: string; loading: boolean; updatedAt?: Date; results: Record<string, DashboardResult> }

export function useServiceDashboardData(resources: DashboardResource[], scope: string) {
  const { fetchData } = useFetch();
  const fetchRef = useRef(fetchData);
  fetchRef.current = fetchData;
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<DashboardState>({ scope: '', loading: true, results: {} });
  const requestKey = JSON.stringify(resources);
  useEffect(() => {
    let active = true;
    // Clear data on every permission, tenant or branch change. Never show stale totals
    // from another scope, even while the replacement request is still loading.
    setState({ scope, loading: resources.length > 0, results: {} });
    if (!resources.length) return () => { active = false; };
    void Promise.all(resources.map(async resource => {
      try {
        const response = await fetchRef.current<unknown>({ endpoint: resource.endpoint, method: 'GET', silent: true, showToastOnError: false, noRedirect: true });
        const result: DashboardResult = response?.success && response.data !== undefined && response.data !== null
          ? { data: response.data }
          : { error: 'Summary unavailable. Try refreshing or check your access.' };
        return [resource.id, result] as const;
      } catch {
        return [resource.id, { error: 'Summary unavailable. Try refreshing.' }] as const;
      }
    })).then(results => {
      if (active) setState({ scope, loading: false, updatedAt: new Date(), results: Object.fromEntries(results) });
    });
    return () => { active = false; };
    // requestKey is the serialized resource list, so the effect only runs when
    // authorized endpoints change rather than on the array's identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, requestKey, revision]);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  const current: DashboardState = state.scope === scope ? state : { scope, loading: resources.length > 0, results: {} };
  return { ...current, refresh };
}
