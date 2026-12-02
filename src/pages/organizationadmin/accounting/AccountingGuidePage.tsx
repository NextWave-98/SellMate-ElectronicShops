import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';

const steps = [
  { title: '1. Set up your accounts', to: '..', text: 'Create cash, bank, customer receivable, supplier payable, service income and expense accounts. Review opening balances against your records.' },
  { title: '2. Configure payment methods', to: '../setup', text: 'Map service payments and supplier payments to their settlement accounts. Assign service income, expense and stock usage categories. Branch-specific rules take priority.' },
  { title: '3. Review and post service transactions', to: '../mapping', text: 'Choose a supported service or stock source, date range and branch. Preview the entries and check the amounts before posting. Correct missing source information before retrying.' },
  { title: '4. Record rental and other manual entries', to: '../journals', text: 'Use Quick Entry or a balanced journal for income, expenses and transfers that have no supported source transaction. Keep refundable rental deposits in a liability account until released or applied. Check the booking payment records before posting to avoid duplication.' },
  { title: '5. Reconcile and close', to: '../bank-recon', text: 'Match bank statements against the ledger, review trial balance and financial reports, then close the accounting period when your review is complete.' },
];

export default function AccountingGuidePage() {
  return <div className="max-w-4xl space-y-4">
    <div><h2 className="text-xl font-bold">Service & Rental Accounting Guide</h2><p className="mt-2 text-sm text-muted-foreground">Set up your ledger, review source transactions and reconcile your balances.</p></div>
    {steps.map(step => <Card key={step.title}><CardContent className="space-y-3 p-5"><h3 className="font-semibold">{step.title}</h3><p className="text-sm leading-6 text-muted-foreground">{step.text}</p><Link to={step.to} className="inline-block text-sm font-semibold text-blue-700 underline underline-offset-4">Open section</Link></CardContent></Card>)}
  </div>;
}
