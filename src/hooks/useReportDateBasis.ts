import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { DateBasis, dateBasisLabels } from '@/types/reports.types';

export function useReportDateBasis(scope = 'reports', initial: DateBasis = DateBasis.CREATED) {
  const { user } = useAuth();
  const key = `sellmate.report-date-basis.${scope}.${user?.id ?? 'guest'}`;
  const [selection, setSelection] = useState<{ key: string; basis: DateBasis }>();
  let basis = initial;
  if (selection?.key === key) {
    basis = selection.basis;
  } else {
    try {
      const saved = localStorage.getItem(key);
      if (saved && Object.hasOwn(dateBasisLabels, saved)) basis = saved as DateBasis;
    } catch {
      // The current selection remains usable when browser storage is unavailable.
    }
  }

  function selectBasis(next: DateBasis) {
    setSelection({ key, basis: next });
    try {
      localStorage.setItem(key, next);
    } catch {
      // Storage is only used to remember the selection after reopening the page.
    }
  }

  return [basis, selectBasis] as const;
}
