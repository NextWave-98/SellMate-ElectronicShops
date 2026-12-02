import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, CalendarDays, CarFront, Check, ShieldCheck, Wrench } from 'lucide-react';
import { ServiceBrand } from './ServiceBrand';
import './auth-service.css';

interface AuthSplitLayoutProps {
  children: ReactNode;
  title: ReactNode;
  subtitle: string;
  badge?: string;
}

const capabilities = [
  { icon: CarFront, label: 'Rental management', detail: 'From booking to handover', className: 'service-auth-fleet' },
  { icon: Wrench, label: 'Garage & services', detail: 'Every job, under control', className: 'service-auth-workshop' },
  { icon: CalendarDays, label: 'One connected team', detail: 'People, schedules & finance', className: 'service-auth-team' },
];

export function AuthSplitLayout({ children, title, subtitle, badge }: AuthSplitLayoutProps) {
  return <main className="service-auth-shell">
    <aside className="service-auth-story" aria-label="About SellMate">
      <div className="service-auth-glow service-auth-glow-one" aria-hidden="true" />
      <div className="service-auth-glow service-auth-glow-two" aria-hidden="true" />
      <div className="service-auth-grid" aria-hidden="true" />
      <div className="service-auth-story-inner">
        <Link to="/" className="service-auth-home"><ArrowLeft size={15} /> Back to home</Link>
        <div className="service-auth-story-copy">
          <span className="service-auth-eyebrow"><span /> YOUR OPERATIONS, IN MOTION</span>
          <h2>More time for<br />the road ahead<span>.</span></h2>
          <p>One place for your rentals, garage and service center. Keep every booking, every job and every team moving together.</p>
          <div className="service-auth-visual" aria-hidden="true">
            <div className="service-auth-orbit service-auth-orbit-one" />
            <div className="service-auth-orbit service-auth-orbit-two" />
            <div className="service-auth-hub"><CarFront size={44} strokeWidth={1.5} /><span>ALL CONNECTED</span></div>
            {capabilities.map(({ icon: Icon, label, detail, className }) => <div key={label} className={`service-auth-floating-card ${className}`}>
              <span className="service-auth-feature-icon"><Icon size={20} /></span>
              <div><strong>{label}</strong><small>{detail}</small></div><Check size={14} className="service-auth-feature-check" />
            </div>)}
          </div>
          <div className="service-auth-benefits"><span><Check size={14} /> Rental & fleet</span><span><Check size={14} /> Garage & services</span><span><Check size={14} /> People & finance</span></div>
        </div>
        <div className="service-auth-story-footer"><span>Built for your next chapter.</span><ShieldCheck size={16} /></div>
      </div>
    </aside>
    <section className="service-auth-form-panel" aria-label="Sign in">
      <div className="service-auth-mobile-nav"><Link to="/"><ArrowLeft size={16} /> Home</Link><span>RENTAL & SERVICES</span></div>
      <div className="service-auth-form-wrap">
        <Link to="/" className="service-auth-logo-link" aria-label="SellMate home"><ServiceBrand className="service-auth-logo" /></Link>
        <div className="service-auth-login-card">
          {badge && <span className="service-auth-form-badge"><ShieldCheck size={13} /> {badge}</span>}
          <h1>{title}</h1>
          <p className="service-auth-subtitle">{subtitle}</p>
          {children}
        </div>
        <p className="service-auth-security"><ShieldCheck size={14} /> Your workspace. Securely connected.</p>
      </div>
      <footer className="service-auth-form-footer"><span>© {new Date().getFullYear()} SellMate</span><a href="https://www.nextwavessoftware.com" target="_blank" rel="noopener noreferrer">NextWaves Software <ArrowUpRight size={12} /></a></footer>
    </section>
  </main>;
}
