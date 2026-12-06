'use client';
import { useEffect, useState } from 'react';
import { api, PRIORITIES, type Priority } from '@/lib/api';
import { useLive, useSession } from './session';

export function StaffPanels({ tick }: { tick: number }) {
  const { epoch } = useSession();
  const an = useLive(() => api.analytics(), [epoch]);
  const st = useLive(() => api.settings(), [epoch]);
  const [saving, setSaving] = useState<number | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { if (tick) an.refresh(true); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [tick]);

  const change = async (id: number, p: Priority) => {
    setSaving(id); setNote(null);
    try {
      const updated = await api.setPriority(id, p);
      st.setData((old) => old?.map((s) => (s.category_id === id ? updated : s)) ?? old);
      setNote({ ok: true, text: `${updated.name} now defaults to ${updated.default_priority} for new requests.` });
    } catch (e) { setNote({ ok: false, text: e instanceof Error ? e.message : 'Could not save.' }); }
    finally { setSaving(null); }
  };

  const a = an.data;
  const pct = (n: number) => (a && a.total ? `${(n / a.total) * 100}%` : '0%');
  return (
    <div className="staff-panels">
      <section className="card card-sm" aria-labelledby="h-analytics" data-testid="panel-analytics">
        <h2 id="h-analytics" className="label">Resolution analytics</h2>
        {an.error && !a ? <p className="small danger-text mt2" role="alert">{an.error} <button className="btn btn-ghost btn-sm" onClick={() => an.refresh()}>Retry</button></p>
          : !a ? <div className="skel mt3" style={{ height: 64 }} />
          : <>
            <div className="metric-row">
              <div><div className="xs muted">Mean time to resolve</div><div className="stat-n" data-testid="text-mean-hours">{a.mean_resolution_hours === null ? 'No data' : `${a.mean_resolution_hours.toFixed(1)}h`}</div></div>
              <div><div className="xs muted">Resolved</div><div className="stat-n">{a.resolved}<span className="small muted"> / {a.total}</span></div></div>
              <div><div className="xs muted">Still open</div><div className="stat-n">{a.submitted + a.in_progress}</div></div>
            </div>
            <div className="bar" aria-label={`${a.submitted} submitted, ${a.in_progress} in progress, ${a.resolved} resolved`}>
              <span className="b-sub" style={{ width: pct(a.submitted) }} /><span className="b-prog" style={{ width: pct(a.in_progress) }} /><span className="b-res" style={{ width: pct(a.resolved) }} />
            </div>
          </>}
      </section>
      <section className="card card-sm" aria-labelledby="h-settings" data-testid="panel-settings">
        <h2 id="h-settings" className="label">Category default priority</h2>
        <p className="xs muted mt1">Applies to new requests only. Existing requests keep their priority.</p>
        {st.error && !st.data ? <p className="small danger-text mt2" role="alert">{st.error} <button className="btn btn-ghost btn-sm" onClick={() => st.refresh()}>Retry</button></p>
          : !st.data ? <div className="skel mt3" style={{ height: 64 }} />
          : st.data.length === 0 ? <p className="small muted mt2">No categories configured.</p>
          : <div className="mt2">{st.data.map((s) => (
            <div key={s.category_id} className="setting-row">
              <label htmlFor={`prio-${s.category_id}`} className="small truncate">{s.name}</label>
              <select id={`prio-${s.category_id}`} data-testid={`select-priority-${s.category_id}`} className="field" value={s.default_priority} disabled={saving !== null} onChange={(e) => change(s.category_id, e.target.value as Priority)}>
                {PRIORITIES.map((p) => <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
          ))}</div>}
        {note && <p role="status" className={`xs mt2 ${note.ok ? 'primary-text' : 'danger-text'}`}>{note.text}</p>}
      </section>
    </div>
  );
}
