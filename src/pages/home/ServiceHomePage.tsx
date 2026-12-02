import { ServiceBrand } from '../../components/auth/ServiceBrand';
import { Link } from 'react-router-dom';
import { Car, Wrench, CalendarDays, ArrowRight, BookOpen, Users } from 'lucide-react';

export default function ServiceHomePage() {
  return <main className="min-h-screen bg-slate-50 text-slate-950">
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6"><Link to="/" aria-label="SellMate home"><ServiceBrand className="w-44 sm:w-52" /></Link><Link to="/login" className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800">Sign in</Link></header>
    <section className="mx-auto max-w-6xl px-5 py-16 sm:py-24"><p className="text-sm font-bold uppercase tracking-widest text-blue-600">Rental · Garage · Service Center</p><h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight sm:text-6xl">Keep your fleet moving.<br /><span className="text-blue-700">Keep your service growing.</span></h1><p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">Bookings, vehicles, workshop jobs, teams and accounting. One workspace for your daily operations.</p><Link to="/admin/login" className="mt-8 inline-flex items-center gap-3 rounded-xl bg-blue-700 px-6 py-3.5 font-semibold text-white hover:bg-blue-800">Open your workspace<ArrowRight className="h-5 w-5" /></Link>
      <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[
        { title: 'Vehicle & Equipment Rental', text: 'Fleet, reservations, handovers, agreements and maintenance.', icon: Car },
        { title: 'Garage & Service Center', text: 'Customer vehicles, estimates, job sheets and service reminders.', icon: Wrench },
        { title: 'Appointments & Detailing', text: 'Manage service bookings, wash queues and memberships.', icon: CalendarDays },
        { title: 'People & Payroll', text: 'Staff, attendance, leave requests and salary processing.', icon: Users },
        { title: 'Accounting', text: 'Accounts, journals, reconciliation and financial reporting.', icon: BookOpen },
      ].map(({ title, text, icon: Icon }) => <article key={title} className="rounded-2xl border border-slate-200 bg-white p-6"><Icon className="mb-5 h-6 w-6 text-blue-700" /><h2 className="font-bold">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p></article>)}</div>
    </section>
  </main>;
}
