'use client';
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Circle, CircleDot, Droplets, Inbox, LogIn, LogOut, ShieldAlert, Thermometer, Wifi, Wrench, Zap } from 'lucide-react';
import { STATUSES, type Me, type Status } from '@/lib/api';
import { useSession } from './session';

const catIcon: Record<string, typeof Wrench> = { HVAC: Thermometer, Plumbing: Droplets, Electrical: Zap, Internet: Wifi };
export function CatIcon({ name, size = 16 }: { name: string; size?: number }) {
  const I = catIcon[name] ?? Wrench;
  return <I width={size} height={size} aria-hidden />;
}
export function StatusPill({ s }: { s: Status }) {
  const I = s === 'Resolved' ? CheckCircle2 : s === 'In progress' ? CircleDot : Circle;
  const cls = s === 'Resolved' ? 'pill-res' : s === 'In progress' ? 'pill-prog' : 'pill-sub';
  return <span data-testid="status-pill" className={`pill ${cls}`}><I width={12} height={12} aria-hidden />{s}</span>;
}
export function Progress({ s }: { s: Status }) {
  const i = STATUSES.indexOf(s);
  return <div className="progress" aria-label={`Progress: ${s}`}>{STATUSES.map((x, k) => <span key={x} className={k <= i ? 'on' : ''} />)}</div>;
}
export function Skeleton() {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      <div className="skel" style={{ height: 28, width: 192 }} />
      <div className="stats">{[0, 1, 2, 3].map((i) => <div key={i} className="skel" style={{ height: 80 }} />)}</div>
      {[0, 1, 2, 3, 4].map((i) => <div key={i} className="skel" style={{ height: 48 }} />)}
    </div>
  );
}
export function ErrorState({ title = 'Couldn’t load your requests', msg, onRetry }: { title?: string; msg: string; onRetry: () => void }) {
  return (
    <div role="alert" className="card center narrow">
      <AlertTriangle className="danger-text" width={24} height={24} />
      <h2 className="h-sm mt3">{title}</h2>
      <p className="muted small mt1">{msg}</p>
      <button data-testid="button-retry" className="btn btn-ghost mt4" onClick={onRetry}>Try again</button>
    </div>
  );
}
export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div data-testid="state-empty" className="empty">
      <div className="empty-icon"><Inbox width={20} height={20} /></div>
      <h3 className="h-sm mt3">{title}</h3>
      <p className="muted small mt1 empty-body">{body}</p>
      {action && <div className="mt4">{action}</div>}
    </div>
  );
}
export const useTitle = (t: string) => useEffect(() => { document.title = `${t} · Fixdesk`; }, [t]);

const userLabel = (u: Me) => (u.role === 'staff' ? `Staff · ${u.email}` : `${u.email}${u.room_label ? ` · Room ${u.room_label}` : ''}`);

function Header({ me }: { me?: Me }) {
  const { logout } = useSession();
  return (
    <header className="header">
      <div className="wrap header-row">
        <Link href={me?.role === 'staff' ? '/staff' : '/'} data-testid="link-home" className="brand">
          <span className="logo"><Wrench width={14} height={14} /></span>Fixdesk
        </Link>
        {me && <span className="muted small hide-sm truncate">/ {me.residence_name}</span>}
        {me && (
          <div className="header-right">
            <span data-testid="text-user" className="muted xs truncate hide-sm">{userLabel(me)}</span>
            <button data-testid="button-logout" className="btn btn-ghost btn-sm" onClick={logout}><LogOut width={14} height={14} />Log out</button>
          </div>
        )}
      </div>
    </header>
  );
}

export function Frame({ me, children }: { me?: Me; children: ReactNode }) {
  return (
    <div className="page">
      <Header me={me} />
      <main className="wrap main">{children}</main>
    </div>
  );
}

/** Guards a page on session state and role. */
export function Guard({ role, children }: { role?: 'student' | 'staff'; children: (me: Me) => ReactNode }) {
  const { state, reload, logout } = useSession();
  useEffect(() => { if (state.kind === 'anon') window.location.replace('/login'); }, [state.kind]);
  if (state.kind === 'loading' || state.kind === 'anon') return <Frame><Skeleton /></Frame>;
  if (state.kind === 'error') return <Frame><ErrorState title="Couldn’t reach Fixdesk" msg={state.msg} onRetry={reload} /></Frame>;
  if (state.kind === 'forbidden') return (
    <Frame>
      <div className="card center narrow" data-testid="state-not-provisioned">
        <ShieldAlert className="danger-text" width={24} height={24} />
        <h1 className="h-sm mt3">Demo account not connected</h1>
        <p className="muted small mt1">Your identity was verified, but it isn’t linked to an assessment account. Sign in with a configured student or staff account.</p>
        <button data-testid="button-logout" className="btn btn-primary mt4" onClick={logout}><LogOut width={14} height={14} />Use another account</button>
      </div>
    </Frame>
  );
  const me = state.me;
  if (role && me.role !== role) return (
    <Frame me={me}>
      <Empty title={role === 'staff' ? 'Staff only' : 'This is the student view'} body="This page isn’t available for your account."
        action={<Link className="btn btn-primary" href={me.role === 'staff' ? '/staff' : '/'}>Go to my dashboard</Link>} />
    </Frame>
  );
  return <Frame me={me}>{children(me)}</Frame>;
}

export function LoginCard() {
  const [embedded, setEmbedded] = useState(false);
  useEffect(() => { setEmbedded(window.self !== window.top); }, []);
  return (
    <div className="card narrow login">
      <span className="logo logo-lg"><Wrench width={20} height={20} /></span>
      <h1 className="h-lg mt4">Fixdesk</h1>
      <p className="muted small mt1">Report room faults and track them until they’re fixed. Sign in with your assessment account to continue.</p>
      <a data-testid="button-login" className="btn btn-primary btn-lg mt4 full"
        href="/api/login" target={embedded ? '_blank' : undefined}
        rel={embedded ? 'noopener noreferrer' : undefined}
        aria-describedby="login-help"><LogIn width={16} height={16} />Log in</a>
      <p id="login-help" className="muted xs mt3">
        {embedded ? 'Secure sign-in opens in a new tab. Continue using Fixdesk there.' : 'Use the sign-in provider connected to your assessment account.'}
      </p>
    </div>
  );
}
