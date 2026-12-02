import { NavLink, Outlet } from 'react-router-dom';
import { BookOpen, FileText, BarChart3, CalendarRange, Landmark, Settings2, ListChecks, CircleHelp } from 'lucide-react';
import { useT } from '../../../i18n/useT';
import LanguageSwitcher from '../../../components/common/LanguageSwitcher';

const navItems = [
  { to: '.', end: true, label: 'Chart of Accounts', icon: FileText },
  { to: 'journals', end: false, label: 'Journal Entries', icon: BookOpen },
  { to: 'mapping', end: false, label: 'Transaction Mapping', icon: ListChecks },
  { to: 'setup', end: false, label: 'Payment Setup', icon: Settings2 },
  { to: 'reports', end: false, label: 'Reports', icon: BarChart3 },
  { to: 'periods', end: false, label: 'Periods', icon: CalendarRange },
  { to: 'bank-recon', end: false, label: 'Bank Recon', icon: Landmark },
  { to: 'guide', end: false, label: 'Mapping Guide', icon: CircleHelp },
];

/** Shared shell for the Accounting sub-pages. */
export default function AccountingLayout() {
  const { t } = useT();

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-bold flex items-center gap-2 text-orange-800">
          <BookOpen className="w-7 h-7" /> {t('accounting')}
        </h1>
        <LanguageSwitcher />
      </div>

      <nav aria-label="Accounting sections" className="flex flex-wrap gap-1 border-b pb-px">
        {navItems.map(({ to, end, label, icon: Icon }) => (
          <NavLink
            key={label}
            to={to}
            end={end}
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-t-md border-b-2 transition-colors ${
                isActive
                  ? 'border-orange-600 text-orange-700 bg-orange-50'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-orange-50/50'
              }`
            }
          >
            <Icon className="w-4 h-4" /> {label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}
