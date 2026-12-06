'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, Download, Plus, Search, X } from 'lucide-react';
import { api, fmtDate, nextStatus, reqCode, STATUSES, type Category, type Me, type Req } from '@/lib/api';
import { useLive, useSession } from './session';
import { CatIcon, Empty, ErrorState, Skeleton, StatusPill, useTitle } from './ui';
import { StaffPanels } from './staff-panels';

type Filters = { q: string; category_id: string; status: string };
const NONE: Filters = { q: '', category_id: '', status: '' };

function FilterBar({ f, set, cats }: { f: Filters; set: (f: Filters) => void; cats: Category[] }) {
  const active = f.q || f.category_id || f.status;
  return (
    <div className="filters">
      <div className="search">
        <Search width={16} height={16} />
        <input data-testid="input-search" type="search" aria-label="Search requests" placeholder="Search title, description, ID or room" value={f.q} onChange={(e) => set({ ...f, q: e.target.value })} className="field" maxLength={100} />
      </div>
      <div className="filter-selects">
        <select data-testid="select-category" aria-label="Filter by category" value={f.category_id} onChange={(e) => set({ ...f, category_id: e.target.value })} className="field">
          <option value="">All categories</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select data-testid="select-status" aria-label="Filter by status" value={f.status} onChange={(e) => set({ ...f, status: e.target.value })} className="field">
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {active && <button data-testid="button-clear-filters" className="btn btn-ghost" onClick={() => set(NONE)}><X width={14} height={14} />Clear</button>}
    </div>
  );
}

function Meta({ r }: { r: Req }) {
  return (
    <span className="chips">
      {r.late && <span className="pill pill-late" data-testid={`badge-late-${r.id}`}><AlertTriangle width={12} height={12} />Over 48h</span>}
      <span className={`pill pill-prio ${r.priority === 'high' ? 'pill-prio-high' : ''}`}>{r.priority}</span>
    </span>
  );
}

export function Dashboard({ me, staff }: { me: Me; staff: boolean }) {
  useTitle(staff ? 'Staff dashboard' : 'My requests');
  const router = useRouter();
  const { epoch } = useSession();
  const [f, setF] = useState<Filters>(NONE);
  const [dq, setDq] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [panelTick, setPanelTick] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { clearTimeout(timer.current); timer.current = setTimeout(() => setDq(f.q.trim()), 250); return () => clearTimeout(timer.current); }, [f.q]);
  useEffect(() => { api.event('dashboard_view').catch(() => {}); }, []);

  const cats = useLive(() => api.categories(), [epoch]);
  const all = useLive(() => api.requests(NONE), [epoch]);
  const list = useLive(() => api.requests({ q: dq, status: f.status, category_id: f.category_id }), [epoch, dq, f.status, f.category_id]);

  const refreshAll = () => { all.refresh(true); list.refresh(true); setPanelTick((n) => n + 1); };
  const onAdvance = async (r: Req) => {
    const n = nextStatus(r.status); if (!n || busy) return;
    setBusy(r.id); setMsg(null);
    try { await api.setStatus(r.id, n); setMsg({ ok: true, text: `${reqCode(r.id)} moved to ${n}.` }); }
    catch (e) { setMsg({ ok: false, text: e instanceof Error ? e.message : 'Could not update status.' }); }
    finally { setBusy(null); refreshAll(); }
  };

  if (all.loading && !all.data) return <Skeleton />;
  if (all.error && !all.data) return <ErrorState msg={all.error} onRetry={() => all.refresh()} />;
  const scoped = all.data ?? [];
  const rows = list.data ?? [];
  const openCount = scoped.filter((r) => r.status !== 'Resolved').length;
  const report = !staff && <Link data-testid="button-report" href="/new" className="btn btn-primary btn-lg"><Plus width={16} height={16} />Report an issue</Link>;
  const heading = staff ? `${me.residence_name} requests` : 'My requests';
  const sub = staff ? `${openCount} open · newest first. Advance each request one stage at a time.`
    : openCount ? `${openCount} open ${openCount === 1 ? 'issue' : 'issues'}. We’ll update the status as staff work on it.` : 'All clear. Report anything that needs fixing.';
  const items = [{ label: 'All requests', v: '', n: scoped.length }, ...STATUSES.map((s) => ({ label: s, v: s, n: scoped.filter((r) => r.status === s).length }))];
  const open = (r: Req) => router.push(`/requests/${r.id}`);
  const who = (r: Req) => (staff ? `Room ${r.room_label ?? '-'}` : fmtDate(r.created_at));
  const Adv = ({ r }: { r: Req }) => {
    const n = nextStatus(r.status);
    if (!staff || !n) return null;
    return <button data-testid={`button-advance-${r.id}`} disabled={busy !== null} onClick={(e) => { e.stopPropagation(); onAdvance(r); }} className="btn btn-ghost btn-sm">{busy === r.id ? 'Saving' : n === 'In progress' ? 'Start work' : 'Mark resolved'}<ArrowRight width={12} height={12} /></button>;
  };

  let body;
  if (list.error && !list.data) body = <ErrorState msg={list.error} onRetry={() => list.refresh()} />;
  else if (list.loading && !list.data) body = <div className="skel" style={{ height: 160 }} />;
  else if (rows.length === 0) body = scoped.length === 0
    ? <Empty title={staff ? 'No requests in this residence yet' : 'Nothing reported yet'} body={staff ? 'New student reports will appear here as soon as they’re submitted.' : 'If something in your room isn’t working, tell us and we’ll keep you posted here.'} action={report} />
    : <Empty title="No matching requests" body="Try a different search term or clear the filters." action={<button className="btn btn-ghost" onClick={() => setF(NONE)}>Clear filters</button>} />;
  else body = (
    <div className="table-wrap">
      <table>
        <thead><tr><th>Request</th><th>Category</th>{staff && <th>Room</th>}<th>Created</th><th>Status</th>{staff && <th className="right">Next step</th>}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} data-testid={`row-request-${r.id}`} onClick={() => open(r)}>
              <td>
                <div className="req-title-cell">
                  <div style={{ minWidth: 0 }}>
                    <Link href={`/requests/${r.id}`} onClick={(e) => e.stopPropagation()} className="break"><span className="code">{reqCode(r.id)}</span><span style={{ fontWeight: 500 }}>{r.title}</span></Link>
                    <div className="mt1"><Meta r={r} /></div>
                    <div className="mt1 xs muted md-only-hide">{r.category} · {who(r)}</div>
                  </div>
                  <span className="md-only-hide"><StatusPill s={r.status} /></span>
                </div>
                {staff && <div className="mt2 md-only-hide"><Adv r={r} /></div>}
              </td>
              <td className="md-cell"><span className="inline-ic muted"><CatIcon name={r.category} size={14} />{r.category}</span></td>
              {staff && <td className="md-cell">{r.room_label ?? '-'}</td>}
              <td className="md-cell nowrap muted">{fmtDate(r.created_at)}</td>
              <td className="md-cell"><StatusPill s={r.status} /></td>
              {staff && <td className="md-cell right">{nextStatus(r.status) ? <Adv r={r} /> : <span className="xs muted">Done</span>}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="stack">
      <div className="dash-head">
        <div><p className="eyebrow">{staff ? 'Staff · task queue' : 'Student dashboard'}</p><h1 className="h-lg mt1" data-testid="text-heading">{heading}</h1><p className="muted small mt1">{sub}</p></div>
        {report}
        {staff && <a data-testid="link-export-csv" href={api.csvUrl} download className="btn btn-ghost btn-lg"><Download width={16} height={16} />Export open (CSV)</a>}
      </div>
      <div className="stats">
        {items.map((it) => (
          <button key={it.label} data-testid={`stat-${it.label}`} aria-pressed={f.status === it.v} onClick={() => setF({ ...f, status: it.v })} className="stat">
            <div className="xs muted">{it.label}</div><div className="stat-n">{it.n}</div>
          </button>
        ))}
      </div>
      {staff && <StaffPanels tick={panelTick} />}
      {msg && <div role="status" className={`banner ${msg.ok ? 'banner-ok' : 'banner-err'}`}>{msg.text}<button aria-label="Dismiss" onClick={() => setMsg(null)}><X width={16} height={16} /></button></div>}
      <FilterBar f={f} set={setF} cats={cats.data ?? []} />
      {body}
      {rows.length > 0 && <p className="xs muted" data-testid="text-count">{rows.length} of {scoped.length} shown</p>}
    </div>
  );
}
