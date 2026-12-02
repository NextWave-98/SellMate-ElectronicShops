export interface LedgerAccount {
  id: string;
  code: string;
  name: string;
  type: string;
  accountKind?: string | null;
  systemKey?: string | null;
  isActive: boolean;
}

export interface AccountingMethod {
  code: string;
  name: string;
  settlementMode: 'DIRECT' | 'CLEARING';
  isActive: boolean;
  builtin: boolean;
}

export interface AccountingLocation { id: string; name: string }
export interface PostingRule { id: string; source: string; selector: string; locationId: string | null; accountId: string }
export interface AccountingConfiguration { methods: AccountingMethod[]; locations: AccountingLocation[]; rules: PostingRule[] }

export interface AccountingSourceTransaction {
  source: string;
  id: string;
  label: string;
  eventAt: string;
  locationName: string | null;
  amount: string | null;
  method: string | null;
  detail: string | null;
  issue: string | null;
  entryNo: string | null;
  journalId: string | null;
  state: string;
}

export interface AccountingMappingResult {
  id: string;
  source: string;
  status: string;
  label?: string;
  message?: string;
  entryNo?: string;
  lines?: { id: string; accountId: string; account?: { code: string; name: string }; debit: string; credit: string }[];
}

export interface QuickEntryResult {
  entryNo?: string;
  lines: { account: string; debit: number; credit: number }[];
}
