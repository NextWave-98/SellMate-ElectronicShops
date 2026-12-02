import { useLayoutEffect, useState, type ReactNode } from 'react';
import { configureClientRegion } from '../utils/regionalRuntime';
import type { RegionalSettings } from '../utils/regional';

export default function RegionalRuntimeBoundary({ region, businessId, children }: {
  region: RegionalSettings; businessId?: string; children: ReactNode;
}) {
  const key = JSON.stringify([businessId, region]);
  const [ready, setReady] = useState('');
  useLayoutEffect(() => { configureClientRegion(region); setReady(key); }, [key, region]);
  // Avoid rendering another tenant's currency while auth/profile scope changes.
  return ready === key ? <>{children}</> : <div role="status" className="p-4">Loading regional settings…</div>;
}
