import { useEffect, useState } from 'react';
import useFetch from './useFetch';
import { useRegionalSettings } from '../context/BusinessContext';
import type { TaxMode } from '../utils/taxPolicy';
export default function usePosTax() {
  const region = useRegionalSettings();
  const { fetchData } = useFetch<{ profile: { taxMode: TaxMode; taxRate: number } | null }>('/global-launch/profile');
  const [quote, setQuote] = useState<{ mode?: TaxMode; rate: number }>({ rate: 0 });
  useEffect(() => {
    let active = true;
    fetchData({ silent: true, showToastOnError: false }).then((res) => {
      if (!active) return;
      const profile = res?.data?.profile;
      setQuote(profile ? { mode: profile.taxMode, rate: Number(profile.taxRate) || 0 } : { rate: 0 });
    });
    return () => { active = false; };
  }, [fetchData, region.countryCode]);
  return quote;
}
