import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Home, Users, ShieldCheck, CalendarClock, Menu } from 'lucide-react';
import { Role } from '../data/schema';
import { useStore } from '../lib/store';
import { DEMO_DATE, fmtDate } from '../lib/rules';
import { useT } from './i18n';
import { can, SUPPLIER_OWN_ID } from '../lib/permissions';

const NAV = [
  ['/app', 'Home'], ['/app/vendors', 'Suppliers'], ['/app/gate', 'Purchase Gate'], ['/app/renewals', 'Renewals'], ['/app/onboarding', 'Add a supplier'],
  ['/app/contracts', 'Contracts'], ['/app/analytics', 'Analytics'], ['/app/ask', 'Ask Bhorosa'], ['/app/memory', 'Memory'], ['/admin/reviews', 'Review queue'],
  ['/admin', 'Admin'], ['/audit', 'Audit'], ['/features', 'Features'], ['/docs', 'Docs'],
];
const MORE = [['/data', 'Data'], ['/security', 'Security'], ['/architecture', 'Architecture'], ['/presentation', 'Presentation'], ['/pitchdeck', 'Pitch deck'], ['/launch', 'Launch kit'], ['/prompt', 'Prompt']];
export const TOUR = [
  { to: '/app/vendors/V-014', text: 'Meghna Dyeing (V-014) is on hold. See why.' },
  { to: '/app/gate?po=PO-1042', text: 'Press "Check this order". The gate blocks PO-1042.' },
  { to: '/app/vendors/V-009', text: 'Turag Dyeing (V-009) is the safer supplier.' },
  { to: '/app/gate?po=PO-1042', text: 'Check the order again, then press "Request exception".' },
  { to: '/audit', text: 'The audit record shows what happened.' },
];

export default function Layout({ children }: { children: ReactNode }) {
  const t = useT();
  const { role, lang, setRole, setLang, tour, setTour } = useStore();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const demo = params.get('demo');
  useEffect(() => { const r = Role.safeParse(demo); if (r.success) setRole(r.data); }, [demo, loc.pathname, setRole]);
  useEffect(() => { setOpen(false); window.scrollTo?.(0, 0); }, [loc.pathname]);
  // A supplier sees only its own answers and the public pages.
  const restricted = !can(role, 'view') && /^\/(app|audit|data|admin\/reviews)/.test(loc.pathname) && loc.pathname !== `/app/questionnaire/${SUPPLIER_OWN_ID}`;
  const link = ([to, label]: string[]) => (
    <NavLink key={to} to={to} end className={({ isActive }) => `block rounded-lg px-3 py-2 no-underline ${isActive ? 'bg-teal !text-white' : '!text-navy hover:bg-stone-100'}`}>{t(label)}</NavLink>
  );
  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-56 shrink-0 border-r border-stone-200 bg-white p-3 md:block">
        <Link to="/" className="mb-3 block text-xl font-bold no-underline">Bhorosa AI</Link>
        <nav aria-label="Main">{[...NAV, ...MORE].map(link)}</nav>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 bg-white px-4 py-2 text-sm">
          <Link to="/" className="font-bold no-underline md:hidden">Bhorosa AI</Link>
          <span>Demo date: <strong>{fmtDate(DEMO_DATE)}</strong></span>
          <span className="rounded bg-stone-100 px-2">Sample data</span>
          <span className="ml-auto">Demo role: <strong>{role}</strong></span>
          <button className="rounded border border-teal px-2 py-1 text-teal" onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}>{lang === 'en' ? 'বাংলা' : 'English'}</button>
        </div>
        {tour !== null && TOUR[tour] && (
          <div className="flex flex-wrap items-center gap-2 bg-teal/10 px-4 py-2" role="status">
            <span><strong>Step {tour + 1} of 5.</strong> {TOUR[tour].text}</span>
            {tour < 4 && <button className="btn" onClick={() => { setTour(tour + 1); nav(TOUR[tour + 1].to); }}>Next step</button>}
            <button className="underline" onClick={() => setTour(null)}>End tour</button>
          </div>
        )}
        <main className="p-4 pb-24 md:p-6">{restricted
          ? <div className="mx-auto max-w-2xl space-y-3"><h1>Not available for suppliers</h1><p>A supplier can see and edit only its own answers.</p><p><Link to={`/app/questionnaire/${SUPPLIER_OWN_ID}`}>Open your answers</Link> · <Link to="/admin">Change demo role</Link></p></div>
          : children}</main>
      </div>
      {open && <div className="fixed inset-x-0 bottom-16 z-10 grid max-h-[70vh] grid-cols-2 gap-1 overflow-auto border-t bg-white p-3 md:hidden">{[...NAV.slice(4), ...MORE].map(link)}</div>}
      <nav aria-label="Phone" className="fixed inset-x-0 bottom-0 z-10 flex h-16 justify-around border-t border-stone-200 bg-white text-sm md:hidden">
        {([['/app', 'Home', Home], ['/app/vendors', 'Suppliers', Users], ['/app/gate', 'Gate', ShieldCheck], ['/app/renewals', 'Renewals', CalendarClock]] as const).map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end className="flex flex-col items-center justify-center no-underline"><Icon size={20} aria-hidden />{t(label)}</NavLink>
        ))}
        <button className="flex flex-col items-center justify-center text-teal" aria-expanded={open} onClick={() => setOpen(!open)}><Menu size={20} aria-hidden />{t('More')}</button>
      </nav>
    </div>
  );
}
