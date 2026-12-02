import { useEffect, useState } from 'react';
import { useAccounting } from './useAccounting';

export interface PaymentMethodOption {
  code: string;
  name: string;
  settlementMode: 'DIRECT' | 'CLEARING';
  builtin: boolean;
}

export function useAccountingMethods(enabled = true) {
  const { listPaymentMethods } = useAccounting();
  const [methods, setMethods] = useState<PaymentMethodOption[]>([]);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    void listPaymentMethods().then((response) => { if (active && Array.isArray(response?.data)) setMethods(response.data); });
    return () => { active = false; };
  }, [enabled, listPaymentMethods]);
  return methods;
}
