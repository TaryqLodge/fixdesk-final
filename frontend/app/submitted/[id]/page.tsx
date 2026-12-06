'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowRight, Check } from 'lucide-react';
import { api, ApiError, reqCode } from '@/lib/api';
import { useLive, useSession } from '@/components/session';
import { Empty, ErrorState, Guard, Skeleton, StatusPill, useTitle } from '@/components/ui';

function Confirmation({ id }: { id: number }) {
  useTitle('Request submitted');
  const { epoch } = useSession();
  const q = useLive(() => (Number.isInteger(id) && id > 0 ? api.get(id) : Promise.reject(new ApiError(404, 'Not found'))), [epoch, id]);
  if (q.loading && !q.data) return <Skeleton />;
  if (!q.data) return q.error.toLowerCase().includes('not found') || q.error.includes('404')
    ? <Empty title="Request not found" body="This confirmation isn’t available for your account." action={<Link className="btn btn-ghost" href="/">Back to dashboard</Link>} />
    : <ErrorState title="Couldn’t load this request" msg={q.error} onRetry={() => q.refresh()} />;
  const r = q.data;
  return (
    <div className="narrow center" style={{ paddingTop: '1rem' }}>
      <div className="empty-icon primary-text" style={{ width: 48, height: 48 }}><Check width={24} height={24} /></div>
      <h1 className="h-lg mt4">We’ve got it</h1>
      <p className="muted small mt2">Your request was saved and is now visible to your residence’s maintenance staff.</p>
      <div className="card mt6" style={{ textAlign: 'left', padding: '1.25rem' }}>
        <div className="xs muted">Request ID</div>
        <div data-testid="text-request-id" className="mono" style={{ fontSize: '1.5rem', fontWeight: 500 }}>{reqCode(r.id)}</div>
        <div className="row-between small mt4" style={{ borderTop: '1px solid hsl(var(--border))', paddingTop: '1rem' }}><span className="truncate">{r.title}</span><StatusPill s={r.status} /></div>
      </div>
      <div className="form-actions mt6" style={{ border: 0, justifyContent: 'center' }}>
        <Link data-testid="link-dashboard" href="/" className="btn btn-ghost btn-lg">Back to my requests</Link>
        <Link data-testid="button-track" href={`/requests/${r.id}`} className="btn btn-primary btn-lg">Track this request<ArrowRight width={16} height={16} /></Link>
      </div>
    </div>
  );
}

export default function SubmittedPage() {
  const { id } = useParams<{ id: string }>();
  return <Guard role="student">{() => <Confirmation id={Number(id)} />}</Guard>;
}
