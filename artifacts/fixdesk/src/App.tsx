import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronRight, Circle, CircleDot,
  Droplets, Inbox, Plus, Search, ShieldAlert, Thermometer, Wifi, Wrench, X, Zap,
} from 'lucide-react';
import {
  advance, createRequest, fmtDate, reqCode, resetLocal, seed, STATUSES, nextStatus, useData, useSession,
  type Enriched, type Status, type User,
} from '@/lib/store';

/* ---------- hash router: #/path?variant=a ---------- */
type Variant = 'a' | 'b' | 'c';
const subHash = (l: () => void) => { window.addEventListener('hashchange', l); return () => window.removeEventListener('hashchange', l); };
function useRoute() {
  const h = useSyncExternalStore(subHash, () => window.location.hash, () => '');
  const [path, q = ''] = h.replace(/^#/, '').split('?');
  const v = new URLSearchParams(q).get('variant');
  const outer = new URLSearchParams(window.location.search).get('variant');
  const variant: Variant = (['a', 'b', 'c'].includes(v ?? '') ? v : ['a', 'b', 'c'].includes(outer ?? '') ? outer : 'a') as Variant;
  return { path: path || '/', variant };
}
function href(path: string, variant: Variant) { return `#${path}?variant=${variant}`; }
function go(path: string, variant: Variant) { window.location.hash = href(path, variant).slice(1); window.scrollTo(0, 0); }
const useTitle = (t: string) => useEffect(() => { document.title = `${t} · Fixdesk`; }, [t]);

/* ---------- small UI ---------- */
const catIcon: Record<string, typeof Wrench> = { HVAC: Thermometer, Plumbing: Droplets, Electrical: Zap, Internet: Wifi };
function CatIcon({ name, className = 'h-4 w-4' }: { name: string; className?: string }) {
  const I = catIcon[name] ?? Wrench; return <I className={className} aria-hidden />;
}
const statusStyle: Record<Status, string> = {
  Submitted: 'bg-[hsl(38_70%_93%)] text-[hsl(30_70%_30%)] border-[hsl(38_55%_80%)]',
  'In progress': 'bg-[hsl(210_45%_94%)] text-[hsl(212_50%_32%)] border-[hsl(210_35%_82%)]',
  Resolved: 'bg-accent text-accent-foreground border-[hsl(150_25%_80%)]',
};
function StatusPill({ s }: { s: Status }) {
  const I = s === 'Resolved' ? CheckCircle2 : s === 'In progress' ? CircleDot : Circle;
  return (
    <span data-testid="status-pill" className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${statusStyle[s]}`}>
      <I className="h-3 w-3" aria-hidden />{s}
    </span>
  );
}
const btn = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 h-9 text-sm font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none';
const btnPrimary = `${btn} bg-primary text-primary-foreground hover:bg-[hsl(153_46%_19%)]`;
const btnGhost = `${btn} border bg-card hover:bg-secondary`;
const field = 'w-full rounded-lg border border-input bg-card px-3 h-9 text-sm placeholder:text-muted-foreground';

function Skeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading requests">
      <div className="fd-skel h-7 w-48" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="fd-skel h-20" />)}</div>
      {[0, 1, 2, 3, 4].map((i) => <div key={i} className="fd-skel h-12" />)}
    </div>
  );
}
function ErrorState({ msg }: { msg: string }) {
  return (
    <div role="alert" className="mx-auto max-w-md rounded-xl border bg-card p-6 text-center">
      <AlertTriangle className="mx-auto h-6 w-6 text-destructive" />
      <h2 className="mt-3 font-semibold">Couldn’t load your requests</h2>
      <p className="mt-1 text-sm text-muted-foreground">{msg}</p>
      <div className="mt-4 flex justify-center gap-2">
        <button data-testid="button-retry" className={btnGhost} onClick={() => window.location.reload()}>Try again</button>
        <button data-testid="button-reset" className={btnPrimary} onClick={() => { if (confirm('Clear demo data saved on this device? Seed data is kept.')) { resetLocal(); window.location.reload(); } }}>Reset local demo data</button>
      </div>
    </div>
  );
}
function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div data-testid="state-empty" className="rounded-xl border border-dashed bg-card px-6 py-12 text-center">
      <div className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-foreground"><Inbox className="h-5 w-5" /></div>
      <h3 className="mt-3 font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ---------- shell ---------- */
const userLabel = (u: User) => {
  const room = seed.rooms.find((r) => r.id === u.room_id);
  return u.role === 'staff' ? `Staff · ${u.email}` : `${u.email}${room ? ` · Room ${room.label}` : ''}`;
};
function Shell({ variant, children }: { variant: Variant; children: ReactNode }) {
  const { user, set } = useSession();
  const { path } = useRoute();
  const residence = seed.residences.find((r) => r.id === user?.residence_id);
  const groups = seed.residences.map((r) => ({ r, users: seed.users.filter((u) => u.residence_id === r.id).sort((a, b) => (a.role === 'staff' ? -1 : 0) - (b.role === 'staff' ? -1 : 0) || a.id - b.id) }));
  const setVariant = (v: Variant) => go(path, v);
  return (
    <div className="min-h-[100dvh]">
      <div className="border-b bg-[hsl(153_46%_24%)] text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded bg-white/15 px-1.5 py-0.5 font-semibold uppercase tracking-wide"><ShieldAlert className="h-3 w-3" />Demo</span>
          <label htmlFor="demo-user" className="opacity-90">Viewing as (simulated, not real sign-in):</label>
          <select id="demo-user" data-testid="select-demo-user" value={user?.id ?? ''} onChange={(e) => {
            const u = seed.users.find((x) => x.id === Number(e.target.value)); if (!u) return;
            set(u.id); go(u.role === 'staff' ? '/staff' : '/', variant);
          }} className="min-w-0 max-w-full flex-1 rounded border border-white/25 bg-[hsl(153_46%_19%)] px-1.5 py-1 text-xs sm:max-w-xs sm:flex-none">
            {groups.map(({ r, users }) => (
              <optgroup key={r.id} label={r.name}>{users.map((u) => <option key={u.id} value={u.id}>{u.role === 'staff' ? 'Staff' : 'Student'} {u.id} · {u.email}</option>)}</optgroup>
            ))}
          </select>
        </div>
      </div>
      <header className="sticky top-0 z-20 border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <a href={href(user?.role === 'staff' ? '/staff' : '/', variant)} data-testid="link-home" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="grid h-7 w-7 place-items-center rounded-md bg-primary text-primary-foreground"><Wrench className="h-3.5 w-3.5" /></span>Fixdesk
          </a>
          <span className="hidden truncate text-sm text-muted-foreground sm:inline">/ {residence?.name ?? 'No residence'}</span>
          <div className="ml-auto flex items-center gap-1 rounded-lg border bg-card p-0.5" role="group" aria-label="Layout variant">
            {(['a', 'b', 'c'] as Variant[]).map((v) => (
              <button key={v} data-testid={`button-variant-${v}`} aria-pressed={variant === v} onClick={() => setVariant(v)}
                className={`h-7 rounded-md px-2 text-xs font-medium ${variant === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                {v.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 pb-8 text-xs text-muted-foreground">
        Prototype only. Requests you create are stored in this browser (localStorage) and are not sent to any server or real maintenance team.
      </footer>
    </div>
  );
}

/* ---------- filters ---------- */
type Filters = { q: string; cat: string; status: string };
function applyFilters(rs: Enriched[], f: Filters) {
  const q = f.q.trim().toLowerCase();
  return rs.filter((r) => (!f.cat || r.category === f.cat) && (!f.status || r.current === f.status) &&
    (!q || `${r.title} ${r.description} ${reqCode(r.id)} ${r.room?.label ?? ''} ${r.author?.email ?? ''}`.toLowerCase().includes(q)));
}
function FilterBar({ f, set, compact }: { f: Filters; set: (f: Filters) => void; compact?: boolean }) {
  const active = f.q || f.cat || f.status;
  return (
    <div className={`flex flex-col gap-2 sm:flex-row sm:items-center ${compact ? '' : ''}`}>
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input data-testid="input-search" type="search" aria-label="Search requests" placeholder="Search title, description, ID or room" value={f.q} onChange={(e) => set({ ...f, q: e.target.value })} className={`${field} pl-9`} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <select data-testid="select-category" aria-label="Filter by category" value={f.cat} onChange={(e) => set({ ...f, cat: e.target.value })} className={`${field} sm:w-36`}>
          <option value="">All categories</option>{seed.categories.map((c) => <option key={c.id}>{c.name}</option>)}
        </select>
        <select data-testid="select-status" aria-label="Filter by status" value={f.status} onChange={(e) => set({ ...f, status: e.target.value })} className={`${field} sm:w-36`}>
          <option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {active && <button data-testid="button-clear-filters" className={`${btnGhost} h-9`} onClick={() => set({ q: '', cat: '', status: '' })}><X className="h-3.5 w-3.5" />Clear</button>}
    </div>
  );
}

/* ---------- three layouts of the same collection ---------- */
function RequestCollection({ rows, variant, staff, onOpen, onAdvance }: {
  rows: Enriched[]; variant: Variant; staff: boolean; onOpen: (r: Enriched) => void; onAdvance?: (r: Enriched) => void;
}) {
  const AdvanceBtn = ({ r }: { r: Enriched }) => {
    const n = nextStatus(r.current);
    if (!staff || !onAdvance || !n) return null;
    return <button data-testid={`button-advance-${r.id}`} onClick={(e) => { e.stopPropagation(); onAdvance(r); }} className={`${btnGhost} h-8 px-2.5 text-xs`}>{n === 'In progress' ? 'Start work' : 'Mark resolved'}<ArrowRight className="h-3 w-3" /></button>;
  };
  const who = (r: Enriched) => (staff ? `Room ${r.room?.label ?? '—'}` : fmtDate(r.created_at));

  if (variant === 'b') return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((r) => (
        <li key={r.id}>
          <article data-testid={`card-request-${r.id}`} onClick={() => onOpen(r)} className="group flex h-full cursor-pointer flex-col rounded-xl border bg-card p-4 transition-colors hover:border-[hsl(153_30%_60%)]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><span className="grid h-7 w-7 place-items-center rounded-lg bg-secondary text-foreground"><CatIcon name={r.category} className="h-3.5 w-3.5" /></span>{r.category}</span>
              <StatusPill s={r.current} />
            </div>
            <h3 className="mt-3 line-clamp-2 font-semibold leading-snug">{r.title}</h3>
            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{r.description}</p>
            <Progress s={r.current} />
            <div className="mt-auto flex items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
              <span className="font-mono">{reqCode(r.id)} · {who(r)}</span>
              <AdvanceBtn r={r} />
              {!staff && <a href="#" onClick={(e) => { e.preventDefault(); onOpen(r); }} className="inline-flex items-center gap-0.5 font-medium text-primary">View<ChevronRight className="h-3 w-3" /></a>}
            </div>
          </article>
        </li>
      ))}
    </ul>
  );

  if (variant === 'c') return (
    <ul className="divide-y border-y">
      {rows.map((r) => (
        <li key={r.id}>
          <button data-testid={`row-request-${r.id}`} onClick={() => onOpen(r)} className="flex w-full items-center gap-3 px-1 py-3.5 text-left hover:bg-secondary/60">
            <span className={`h-2 w-2 shrink-0 rounded-full ${r.current === 'Resolved' ? 'bg-primary' : r.current === 'In progress' ? 'bg-[hsl(212_50%_45%)]' : 'bg-[hsl(34_75%_50%)]'}`} aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px]">{r.title}</span>
              <span className="block text-xs text-muted-foreground">{r.current} · {r.category} · {who(r)}</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <table className="w-full text-sm">
        <thead className="hidden border-b bg-secondary/50 text-left text-xs text-muted-foreground md:table-header-group">
          <tr><th className="px-4 py-2 font-medium">Request</th><th className="px-2 py-2 font-medium">Category</th>{staff && <th className="px-2 py-2 font-medium">Room</th>}<th className="px-2 py-2 font-medium">Created</th><th className="px-2 py-2 font-medium">Status</th>{staff && <th className="px-4 py-2 text-right font-medium">Next step</th>}</tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((r) => (
            <tr key={r.id} data-testid={`row-request-${r.id}`} onClick={() => onOpen(r)} className="cursor-pointer hover:bg-secondary/50">
              <td className="px-4 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><span className="mr-2 font-mono text-xs text-muted-foreground">{reqCode(r.id)}</span><span className="font-medium">{r.title}</span>
                    <div className="mt-1 text-xs text-muted-foreground md:hidden">{r.category} · {who(r)}</div></div>
                  <span className="md:hidden"><StatusPill s={r.current} /></span>
                </div>
                {staff && <div className="mt-2 md:hidden"><AdvanceBtn r={r} /></div>}
              </td>
              <td className="hidden px-2 md:table-cell"><span className="inline-flex items-center gap-1.5 text-muted-foreground"><CatIcon name={r.category} className="h-3.5 w-3.5" />{r.category}</span></td>
              {staff && <td className="hidden px-2 md:table-cell">{r.room?.label ?? '—'}</td>}
              <td className="hidden whitespace-nowrap px-2 text-muted-foreground md:table-cell">{fmtDate(r.created_at)}</td>
              <td className="hidden px-2 md:table-cell"><StatusPill s={r.current} /></td>
              {staff && <td className="hidden px-4 text-right md:table-cell">{nextStatus(r.current) ? <AdvanceBtn r={r} /> : <span className="text-xs text-muted-foreground">Done</span>}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Progress({ s }: { s: Status }) {
  const i = STATUSES.indexOf(s);
  return <div className="my-3 flex gap-1" aria-label={`Progress: ${s}`}>{STATUSES.map((x, k) => <span key={x} className={`h-1 flex-1 rounded-full ${k <= i ? 'bg-primary' : 'bg-secondary'}`} />)}</div>;
}
function Stats({ rows, f, set }: { rows: Enriched[]; f: Filters; set: (f: Filters) => void }) {
  const items: { label: string; v: string; n: number }[] = [
    { label: 'All requests', v: '', n: rows.length },
    ...STATUSES.map((s) => ({ label: s, v: s, n: rows.filter((r) => r.current === s).length })),
  ];
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      {items.map((it) => (
        <button key={it.label} data-testid={`stat-${it.label}`} aria-pressed={f.status === it.v} onClick={() => set({ ...f, status: it.v })}
          className={`rounded-xl border p-3 text-left transition-colors ${f.status === it.v ? 'border-primary bg-accent' : 'bg-card hover:bg-secondary/60'}`}>
          <div className="text-xs text-muted-foreground">{it.label}</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{it.n}</div>
        </button>
      ))}
    </div>
  );
}

/* ---------- dashboards (student + staff share structure) ---------- */
function Dashboard({ staff, variant }: { staff: boolean; variant: Variant }) {
  const data = useData();
  const { user } = useSession();
  const [f, setF] = useState<Filters>({ q: '', cat: '', status: '' });
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useTitle(staff ? 'Staff dashboard' : 'My requests');
  const scoped = useMemo(() => data.state !== 'ready' || !user ? [] :
    data.all.filter((r) => staff ? r.author?.residence_id === user.residence_id : r.user_id === user.id), [data, user, staff]);
  const rows = applyFilters(scoped, f);

  if (data.state === 'loading') return <Skeleton />;
  if (data.state === 'error') return <ErrorState msg={data.error} />;
  if (!user) return <ErrorState msg="Seed users are missing. Check src/seed-data.json." />;
  if ((user.role === 'staff') !== staff) {
    return <Empty title={staff ? 'Staff view needs a staff demo user' : 'This is the student view'} body="Use the demo switcher at the top to choose a matching user."
      action={<a className={btnPrimary} href={href(user.role === 'staff' ? '/staff' : '/', variant)}>Go to my dashboard</a>} />;
  }
  const open = (r: Enriched) => go(`/request/${r.id}`, variant);
  const onAdvance = (r: Enriched) => {
    if (data.state !== 'ready') return;
    const err = advance(data.local, r, user.id);
    setMsg(err ? { ok: false, text: err } : { ok: true, text: `${reqCode(r.id)} moved to ${nextStatus(r.current)}.` });
  };
  const report = !staff && <a data-testid="button-report" href={href('/new', variant)} className={`${btnPrimary} h-10 px-4`}><Plus className="h-4 w-4" />Report an issue</a>;
  const residence = seed.residences.find((r) => r.id === user.residence_id)?.name;
  const openCount = scoped.filter((r) => r.current !== 'Resolved').length;
  const empty = scoped.length === 0
    ? <Empty title={staff ? 'No requests in this residence yet' : 'Nothing reported yet'} body={staff ? 'New student reports will appear here as soon as they’re submitted.' : 'If something in your room isn’t working, tell us and we’ll keep you posted here.'} action={report} />
    : <Empty title="No matching requests" body="Try a different search term or clear the filters." action={<button className={btnGhost} onClick={() => setF({ q: '', cat: '', status: '' })}>Clear filters</button>} />;
  const list = rows.length ? <RequestCollection rows={rows} variant={variant} staff={staff} onOpen={open} onAdvance={onAdvance} /> : empty;
  const banner = msg && (
    <div role="status" className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm ${msg.ok ? 'bg-accent text-accent-foreground' : 'border-destructive/40 bg-[hsl(4_70%_96%)] text-destructive'}`}>
      {msg.text}<button aria-label="Dismiss" onClick={() => setMsg(null)}><X className="h-4 w-4" /></button>
    </div>
  );
  const heading = staff ? `${residence ?? 'Residence'} requests` : 'My requests';
  const sub = staff ? `${openCount} open · newest first. Advance each request one stage at a time.` : openCount ? `${openCount} open ${openCount === 1 ? 'issue' : 'issues'}. We’ll update the status as staff work on it.` : 'All clear. Report anything that needs fixing.';

  if (variant === 'a') return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="text-xs font-medium uppercase tracking-wider text-primary">{staff ? 'Staff · task queue' : 'Student dashboard'}</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">{heading}</h1><p className="mt-1 text-sm text-muted-foreground">{sub}</p></div>
        {report}
      </div>
      <Stats rows={scoped} f={f} set={setF} />
      {banner}
      <FilterBar f={f} set={setF} />
      {list}
    </div>
  );
  if (variant === 'b') return (
    <div className="space-y-5">
      {!staff ? (
        <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex-1"><h1 className="text-2xl font-semibold tracking-tight">Hi there, what needs fixing?</h1><p className="mt-1 text-sm text-muted-foreground">{sub}</p></div>
          {report}
        </div>
      ) : <div><h1 className="text-2xl font-semibold tracking-tight">{heading}</h1><p className="mt-1 text-sm text-muted-foreground">{sub}</p></div>}
      {banner}
      <FilterBar f={f} set={setF} />
      <p className="text-xs text-muted-foreground" data-testid="text-count">{rows.length} of {scoped.length} shown</p>
      {list}
    </div>
  );
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-3"><h1 className="text-xl font-semibold tracking-tight">{heading}</h1>{!staff && <a data-testid="button-report" href={href('/new', variant)} className={btnPrimary}><Plus className="h-4 w-4" />Report an issue</a>}</div>
      <FilterBar f={f} set={setF} compact />
      {banner}
      {list}
      {rows.length > 0 && <p className="text-xs text-muted-foreground">{rows.length} {rows.length === 1 ? 'request' : 'requests'}</p>}
    </div>
  );
}

/* ---------- new request ---------- */
function NewRequest({ variant }: { variant: Variant }) {
  useTitle('Report an issue');
  const data = useData();
  const { user } = useSession();
  const [v, setV] = useState({ title: '', category: '', description: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof v, string>>>({});
  const [saveErr, setSaveErr] = useState('');
  if (data.state === 'loading') return <Skeleton />;
  if (data.state === 'error') return <ErrorState msg={data.error} />;
  if (!user || user.role !== 'student') return <Empty title="Only students can report issues" body="Switch to a student in the demo bar to try this." action={<a className={btnGhost} href={href('/staff', variant)}>Back to staff dashboard</a>} />;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = v.title.trim(), d = v.description.trim();
    const errs: typeof errors = {};
    if (!t) errs.title = 'Add a short title.'; else if (t.length > 80) errs.title = 'Keep the title to 80 characters or fewer.';
    if (!v.category) errs.category = 'Choose a category.';
    if (!d) errs.description = 'Describe what’s wrong.'; else if (d.length > 500) errs.description = 'Keep the description to 500 characters or fewer.';
    setErrors(errs); setSaveErr('');
    if (Object.keys(errs).length) { document.getElementById(`f-${Object.keys(errs)[0]}`)?.focus(); return; }
    const res = createRequest(data.local, { user_id: user.id, category_id: Number(v.category), title: t, description: d });
    if ('error' in res) { setSaveErr(res.error ?? 'Could not save.'); return; }
    go(`/submitted/${res.id}`, variant);
  };
  const err = (k: keyof typeof v) => errors[k] && <p id={`e-${k}`} className="mt-1.5 text-xs text-destructive">{errors[k]}</p>;
  const room = seed.rooms.find((r) => r.id === user.room_id);
  return (
    <div className="mx-auto max-w-xl">
      <a href={href('/', variant)} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />My requests</a>
      <h1 className="mt-3 text-2xl font-semibold tracking-tight">Report an issue</h1>
      <p className="mt-1 text-sm text-muted-foreground">Room {room?.label ?? '—'}. The more specific you are, the faster staff can fix it.</p>
      <form noValidate onSubmit={submit} className="mt-6 space-y-5 rounded-2xl border bg-card p-5 sm:p-6">
        {saveErr && <div role="alert" className="flex gap-2 rounded-lg border border-destructive/40 bg-[hsl(4_70%_96%)] p-3 text-sm text-destructive"><AlertTriangle className="h-4 w-4 shrink-0" />{saveErr}</div>}
        <div>
          <span className="text-sm font-medium" id="l-category">Category</span>
          <div role="radiogroup" aria-labelledby="l-category" aria-describedby={errors.category ? 'e-category' : undefined} className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {seed.categories.map((c, i) => {
              const on = v.category === String(c.id);
              return (
                <button type="button" role="radio" aria-checked={on} id={i === 0 ? 'f-category' : undefined} key={c.id} data-testid={`radio-category-${c.id}`} onClick={() => setV({ ...v, category: String(c.id) })}
                  className={`flex flex-col items-start gap-2 rounded-xl border p-3 text-left text-sm font-medium transition-colors ${on ? 'border-primary bg-accent text-accent-foreground' : 'hover:bg-secondary/60'}`}>
                  <CatIcon name={c.name} className="h-4 w-4" />{c.name}
                </button>
              );
            })}
          </div>
          {err('category')}
        </div>
        <div>
          <div className="flex justify-between"><label htmlFor="f-title" className="text-sm font-medium">Title</label><span className={`text-xs tabular-nums ${v.title.trim().length > 80 ? 'text-destructive' : 'text-muted-foreground'}`}>{v.title.trim().length}/80</span></div>
          <input id="f-title" data-testid="input-title" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="e.g. Radiator not heating" aria-invalid={!!errors.title} aria-describedby={errors.title ? 'e-title' : undefined} className={`${field} mt-2 h-10 ${errors.title ? 'border-destructive' : ''}`} />
          {err('title')}
        </div>
        <div>
          <div className="flex justify-between"><label htmlFor="f-description" className="text-sm font-medium">Description</label><span className={`text-xs tabular-nums ${v.description.trim().length > 500 ? 'text-destructive' : 'text-muted-foreground'}`}>{v.description.trim().length}/500</span></div>
          <textarea id="f-description" data-testid="input-description" rows={5} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} placeholder="What’s happening, where exactly, and since when?" aria-invalid={!!errors.description} aria-describedby={errors.description ? 'e-description' : undefined} className={`${field} mt-2 h-auto py-2 ${errors.description ? 'border-destructive' : ''}`} />
          {err('description')}
        </div>
        <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
          <a data-testid="button-cancel" href={href('/', variant)} className={btnGhost}>Cancel</a>
          <button data-testid="button-submit" type="submit" className={btnPrimary}>Submit request</button>
        </div>
      </form>
    </div>
  );
}

/* ---------- confirmation ---------- */
function Confirmation({ id, variant }: { id: number; variant: Variant }) {
  useTitle('Request submitted');
  const data = useData(); const { user } = useSession();
  if (data.state === 'loading') return <Skeleton />;
  if (data.state === 'error') return <ErrorState msg={data.error} />;
  const r = data.all.find((x) => x.id === id && x.user_id === user?.id);
  if (!r) return <Empty title="Request not found" body="This confirmation doesn’t belong to the current demo user." action={<a className={btnGhost} href={href('/', variant)}>Back to dashboard</a>} />;
  return (
    <div className="mx-auto max-w-md pt-4 text-center">
      <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent text-primary"><Check className="h-6 w-6" /></div>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">We’ve got it</h1>
      <p className="mt-2 text-sm text-muted-foreground">Your request was saved and is now visible to your residence’s maintenance staff.</p>
      <div className="mt-6 rounded-2xl border bg-card p-5 text-left">
        <div className="text-xs text-muted-foreground">Request ID</div>
        <div data-testid="text-request-id" className="mt-0.5 font-mono text-2xl font-medium tracking-tight">{reqCode(r.id)}</div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t pt-4 text-sm"><span className="truncate">{r.title}</span><StatusPill s={r.current} /></div>
      </div>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
        <a data-testid="button-track" href={href(`/request/${r.id}`, variant)} className={`${btnPrimary} h-10`}>Track this request<ArrowRight className="h-4 w-4" /></a>
        <a data-testid="link-dashboard" href={href('/', variant)} className={`${btnGhost} h-10`}>Back to my requests</a>
      </div>
    </div>
  );
}

/* ---------- details ---------- */
function Details({ id, variant }: { id: number; variant: Variant }) {
  const data = useData(); const { user } = useSession();
  const [msg, setMsg] = useState('');
  useTitle(`Request ${reqCode(id)}`);
  if (data.state === 'loading') return <Skeleton />;
  if (data.state === 'error') return <ErrorState msg={data.error} />;
  const staff = user?.role === 'staff';
  const back = staff ? '/staff' : '/';
  const r = data.all.find((x) => x.id === id && (staff ? x.author?.residence_id === user?.residence_id : x.user_id === user?.id));
  if (!r) return <Empty title="Request not available" body="It doesn’t exist or isn’t visible to the current demo user." action={<a className={btnGhost} href={href(back, variant)}>Back to dashboard</a>} />;
  const n = nextStatus(r.current);
  const byWho = (uid: number) => { const u = seed.users.find((x) => x.id === uid); return u ? (u.role === 'staff' ? 'Maintenance staff' : u.id === user?.id ? 'You' : u.email) : `User ${uid}`; };
  return (
    <div className="mx-auto max-w-4xl">
      <a href={href(back, variant)} data-testid="link-back" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />{staff ? 'Staff dashboard' : 'My requests'}</a>
      <div className="mt-4 grid gap-6 md:grid-cols-[1fr_280px]">
        <section className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className="font-mono">{reqCode(r.id)}</span><span aria-hidden>·</span><span className="inline-flex items-center gap-1"><CatIcon name={r.category} className="h-3.5 w-3.5" />{r.category}</span></div>
          <h1 className="mt-2 break-words text-2xl font-semibold tracking-tight">{r.title}</h1>
          <div className="mt-3"><StatusPill s={r.current} /></div>
          <p className="mt-5 whitespace-pre-wrap break-words leading-relaxed">{r.description}</p>
          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border bg-card p-4 text-sm">
            <div><dt className="text-xs text-muted-foreground">Room</dt><dd className="mt-0.5 font-medium">{r.room?.label ?? '—'}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Reported</dt><dd className="mt-0.5 font-medium">{fmtDate(r.created_at, true)}</dd></div>
            {staff && <div className="col-span-2"><dt className="text-xs text-muted-foreground">Reported by</dt><dd className="mt-0.5 break-all font-medium">{r.author?.email}</dd></div>}
          </dl>
          {staff && (
            <div className="mt-4 rounded-xl border bg-card p-4">
              <div className="text-sm font-medium">Next step</div>
              {n ? <>
                <p className="mt-1 text-sm text-muted-foreground">Move from {r.current} to {n}. Stages can’t be skipped or reversed.</p>
                <button data-testid="button-advance" className={`${btnPrimary} mt-3`} onClick={() => { const e = advance(data.local, r, user!.id); setMsg(e ?? ''); }}>{n === 'In progress' ? 'Start work' : 'Mark resolved'}<ArrowRight className="h-4 w-4" /></button>
              </> : <p className="mt-1 text-sm text-muted-foreground">Resolved. No further changes are possible.</p>}
              {msg && <p role="alert" className="mt-2 text-sm text-destructive">{msg}</p>}
            </div>
          )}
        </section>
        <aside>
          <h2 className="text-sm font-medium">Status history</h2>
          <Progress s={r.current} />
          <ol className="relative mt-2 space-y-4 border-l pl-5" data-testid="list-history">
            {r.history.map((h) => (
              <li key={h.id} className="relative">
                <span className={`absolute -left-[26px] top-1 h-2.5 w-2.5 rounded-full border-2 border-background ${h.new_status === r.current ? 'bg-primary' : 'bg-[hsl(var(--input))]'}`} />
                <div className="text-sm font-medium">{h.old_status ? `${h.old_status} → ${h.new_status}` : h.new_status}</div>
                <div className="text-xs text-muted-foreground">{fmtDate(h.changed_at, true)} · {byWho(h.changed_by)}</div>
              </li>
            ))}
            {r.history.length === 0 && <li className="text-sm text-muted-foreground">No history recorded.</li>}
          </ol>
        </aside>
      </div>
    </div>
  );
}

/* ---------- app ---------- */
function App() {
  const { path, variant } = useRoute();
  const { user } = useSession();
  useEffect(() => { if (!window.location.hash) window.history.replaceState(null, '', href('/', variant)); }, [variant]);
  let m: RegExpMatchArray | null;
  let page: ReactNode;
  if (path === '/') page = <Dashboard key="s" staff={user?.role === 'staff' ? true : false} variant={variant} />;
  else if (path === '/staff') page = <Dashboard key="t" staff variant={variant} />;
  else if (path === '/new') page = <NewRequest variant={variant} />;
  else if ((m = path.match(/^\/submitted\/(\d+)$/))) page = <Confirmation id={Number(m[1])} variant={variant} />;
  else if ((m = path.match(/^\/request\/(\d+)$/))) page = <Details id={Number(m[1])} variant={variant} />;
  else page = <Empty title="Page not found" body="That link doesn’t match a Fixdesk screen." action={<a className={btnPrimary} href={href('/', variant)}>Go to dashboard</a>} />;
  return <Shell variant={variant}>{page}</Shell>;
}

export default App;
