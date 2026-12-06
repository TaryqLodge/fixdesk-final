import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="wrap main">
      <div className="empty"><h1 className="h-sm">Page not found</h1><p className="muted small mt1">That link doesn’t match a Fixdesk screen.</p>
        <div className="mt4"><Link className="btn btn-primary" href="/">Go to dashboard</Link></div></div>
    </main>
  );
}
