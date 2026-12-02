import { useId } from 'react';
import { DateBasis, dateBasisLabels } from '@/types/reports.types';

export function ReportDateBasisPicker({ basis, onChange, label = 'Filter by date' }: {
  basis: DateBasis;
  onChange: (basis: DateBasis) => void;
  label?: string;
}) {
  const helpId = useId();
  return <div className="space-y-1">
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      <select
        aria-describedby={helpId}
        value={basis}
        onChange={(event) => onChange(event.target.value as DateBasis)}
        className="h-9 w-full max-w-xs rounded-md border border-input bg-background px-2"
      >
        {Object.entries(dateBasisLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </label>
    <p id={helpId} className="text-xs text-muted-foreground">
      {basis === DateBasis.CREATED
        ? 'Use the day each record was first saved.'
        : basis === DateBasis.UPDATED
          ? 'Use the last saved change on each record. Records with no update timestamp use their created date.'
          : 'Use the report’s business date, such as a payment, completion or journal entry date.'}
      {' '}Your choice is remembered on this browser.
    </p>
  </div>;
}
