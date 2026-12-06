'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight } from 'lucide-react';
import { api, ApiError, fmtDate, nextStatus, reqCode, type Me, type ReqDetail } from '@/lib/api';
import { useLive, useSession } from '@/components/session';
import { CatIcon, Empty, ErrorState, Guard, Progress, Skeleton, StatusPill, useTitle } from '@/components/ui';

function Details({ id, me }: { id: number; me: Me }) {
  useTitle(`Request ${reqCode(id)}`);
  const router = useRouter();
  const { epoch } = useSession();
  const staff = me.role === 'staff';
  const back = staff ? '/staff' : '/';
  const valid = Number.isInteger(id) && id > 0;
  const [notFound, setNotFound] = useState(false);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const q = useLive<ReqDetail>(async () => {
    try { const d = await api.get(id); setNotFound(false); return d; }
    catch (e) { if (e instanceof ApiError && e.status === 404) setNotFound(true); throw e; }
  }, [epoch, id]);
  useEffect(() => { if (valid) api.event('request_detail_view', id).catch(() => {}); }, [id, valid]);

  if (!valid || notFound) return <Empty title="Request not available" body="It doesn’t exist or isn’t visible to your account." action={<Link className="btn btn-ghost" href={back}>Back to dashboard</Link>} />;
  if (q.loading && !q.data) return <Skeleton />;
  if (!q.data) return <ErrorState title="Couldn’t load this request" msg={q.error} onRetry={() => q.refresh()} />;
  const r = q.data;
  const n = nextStatus(r.status);
  const byWho = (uid: number) => (uid === me.id ? 'You' : uid === r.user_id ? 'Student' : 'Maintenance staff');
  const advance = async () => {
    if (!n || busy) return;
    setBusy(true); setMsg('');
    try { q.setData(await api.setStatus(r.id, n)); }
    catch (e) { setMsg(e instanceof Error ? e.message : 'Could not update status.'); q.refresh(true); }
    finally { setBusy(false); }
  };
  const remove = async () => {
    if (deleting || !window.confirm('Delete this unstarted request? This can’t be undone.')) return;
    setDeleting(true); setMsg('');
    try {
      await api.delete(id);
      router.replace(back);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not delete this request.');
      q.refresh(true);
      setDeleting(false);
    }
  };
  return (
    <div style={{ maxWidth: '56rem', margin: '0 auto' }}>
      <Link href={back} data-testid="link-back" className="back"><ArrowLeft width={16} height={16} />{staff ? 'Staff dashboard' : 'My requests'}</Link>
      <div className="detail-grid">
        <section style={{ minWidth: 0 }}>
          <div className="xs muted inline-ic" style={{ flexWrap: 'wrap' }}><span className="mono">{reqCode(r.id)}</span><span aria-hidden>·</span><span className="inline-ic"><CatIcon name={r.category} size={14} />{r.category}</span></div>
          <h1 className="h-lg mt2 break" data-testid="text-title">{r.title}</h1>
          <div className="mt3 chips">
            <StatusPill s={r.status} />
            <span className={`pill pill-prio ${r.priority === 'high' ? 'pill-prio-high' : ''}`}>{r.priority} priority</span>
            {r.late && <span className="pill pill-late"><AlertTriangle width={12} height={12} />Open over 48h</span>}
          </div>
          <p className="mt6 pre break">{r.description}</p>
          {!staff && r.status === 'Submitted' && (
            <button data-testid="button-delete-request" className="btn btn-ghost mt4" disabled={deleting} onClick={remove}>
              {deleting ? 'Deleting…' : 'Delete unstarted request'}
            </button>
          )}
          {msg && !staff && <p role="alert" className="small danger-text mt2">{msg}</p>}
          <dl className="dl card card-sm mt6" style={{ margin: '1.5rem 0 0' }}>
            <div><dt>Room</dt><dd>{r.room_label ?? '-'}</dd></div>
            <div><dt>Reported</dt><dd>{fmtDate(r.created_at, true)}</dd></div>
          </dl>
          {staff && (
            <div className="card card-sm mt4">
              <div className="label">Next step</div>
              {n ? <>
                <p className="muted small mt1">Move from {r.status} to {n}. Stages can’t be skipped or reversed.</p>
                <button data-testid="button-advance" className="btn btn-primary mt3" disabled={busy} onClick={advance}>{busy ? 'Saving' : n === 'In progress' ? 'Start work' : 'Mark resolved'}<ArrowRight width={16} height={16} /></button>
              </> : <p className="muted small mt1">Resolved. No further changes are possible.</p>}
              {msg && <p role="alert" className="small danger-text mt2">{msg}</p>}
            </div>
          )}
        </section>
        <aside>
          <h2 className="label">Status history</h2>
          <Progress s={r.status} />
          <ol className="timeline" data-testid="list-history">
            {r.history.map((h) => (
              <li key={h.id}>
                <span className={`dot ${h.new_status === r.status ? 'on' : ''}`} />
                <div className="small" style={{ fontWeight: 500 }}>{h.old_status ? `${h.old_status} to ${h.new_status}` : h.new_status}</div>
                <div className="xs muted">{fmtDate(h.changed_at, true)} · {byWho(h.changed_by)}</div>
              </li>
            ))}
            {r.history.length === 0 && <li className="small muted">No history recorded.</li>}
          </ol>
        </aside>
      </div>
    </div>
  );
}

export default function RequestPage() {
  const { id } = useParams<{ id: string }>();
  return <Guard>{(me) => <Details id={Number(id)} me={me} />}</Guard>;
}
