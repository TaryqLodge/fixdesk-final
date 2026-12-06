'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { api, ApiError, type Me } from '@/lib/api';
import { useLive, useSession } from '@/components/session';
import { CatIcon, ErrorState, Guard, useTitle } from '@/components/ui';

type V = { title: string; category: string; description: string };
type K = keyof V;

function NewForm({ me }: { me: Me }) {
  useTitle('Report an issue');
  const router = useRouter();
  const { epoch } = useSession();
  const cats = useLive(() => api.categories(), [epoch]);
  const [v, setV] = useState<V>({ title: '', category: '', description: '' });
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({});
  const [saveErr, setSaveErr] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const t = v.title.trim(), d = v.description.trim();
    const errs: Partial<Record<K, string>> = {};
    if (!v.category) errs.category = 'Choose a category.';
    if (!t) errs.title = 'Add a short title.'; else if (t.length > 80) errs.title = `Keep the title to 80 characters or fewer (currently ${t.length}).`;
    if (!d) errs.description = 'Describe what’s wrong.'; else if (d.length > 500) errs.description = `Keep the description to 500 characters or fewer (currently ${d.length}).`;
    setErrors(errs); setSaveErr('');
    const first = Object.keys(errs)[0];
    if (first) { document.getElementById(`f-${first}`)?.focus(); return; }
    setSaving(true);
    try {
      const r = await api.create({ title: t, description: d, category_id: Number(v.category) });
      router.push(`/submitted/${r.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        const fe: Partial<Record<K, string>> = {};
        if (err.fields.title) fe.title = err.fields.title;
        if (err.fields.description) fe.description = err.fields.description;
        if (err.fields.category_id) fe.category = err.fields.category_id;
        setErrors(fe);
      }
      setSaveErr(err instanceof Error ? err.message : 'Could not save.');
      setSaving(false);
    }
  };
  const err = (k: K) => errors[k] && <p id={`e-${k}`} className="field-err">{errors[k]}</p>;
  const tl = v.title.trim().length, dl = v.description.trim().length;

  return (
    <div style={{ maxWidth: '36rem', margin: '0 auto' }}>
      <Link href="/" className="back"><ArrowLeft width={16} height={16} />My requests</Link>
      <h1 className="h-lg mt3">Report an issue</h1>
      <p className="muted small mt1">Room {me.room_label ?? '-'}. The more specific you are, the faster staff can fix it.</p>
      <form noValidate onSubmit={submit} className="form-card mt6">
        {saveErr && <div role="alert" className="alert-box"><AlertTriangle width={16} height={16} style={{ flexShrink: 0 }} />{saveErr}</div>}
        <div>
          <span className="label" id="l-category">Category</span>
          {cats.error && !cats.data ? <div className="mt2"><ErrorState title="Couldn’t load categories" msg={cats.error} onRetry={() => cats.refresh()} /></div>
            : !cats.data ? <div className="cats">{[0, 1, 2, 3].map((i) => <div key={i} className="skel" style={{ height: 68 }} />)}</div>
            : (
              <div role="radiogroup" aria-labelledby="l-category" aria-describedby={errors.category ? 'e-category' : undefined} className="cats">
                {cats.data.map((c, i) => (
                  <button type="button" role="radio" aria-checked={v.category === String(c.id)} id={i === 0 ? 'f-category' : undefined} key={c.id} data-testid={`radio-category-${c.id}`} onClick={() => setV({ ...v, category: String(c.id) })} className="cat">
                    <CatIcon name={c.name} />{c.name}
                  </button>
                ))}
              </div>
            )}
          {err('category')}
        </div>
        <div>
          <div className="row-between"><label htmlFor="f-title" className="label">Title</label><span className={`xs tabnum ${tl > 80 ? 'danger-text' : 'muted'}`}>{tl}/80</span></div>
          <input id="f-title" data-testid="input-title" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="e.g. Radiator not heating" aria-invalid={!!errors.title} aria-describedby={errors.title ? 'e-title' : undefined} className={`field mt2 ${errors.title ? 'invalid' : ''}`} style={{ height: '2.5rem' }} />
          {err('title')}
        </div>
        <div>
          <div className="row-between"><label htmlFor="f-description" className="label">Description</label><span className={`xs tabnum ${dl > 500 ? 'danger-text' : 'muted'}`}>{dl}/500</span></div>
          <textarea id="f-description" data-testid="input-description" rows={5} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} placeholder="What’s happening, where exactly, and since when?" aria-invalid={!!errors.description} aria-describedby={errors.description ? 'e-description' : undefined} className={`field mt2 ${errors.description ? 'invalid' : ''}`} />
          {err('description')}
        </div>
        <div className="form-actions">
          <Link data-testid="button-cancel" href="/" className="btn btn-ghost">Cancel</Link>
          <button data-testid="button-submit" type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Submitting' : 'Submit request'}</button>
        </div>
      </form>
    </div>
  );
}

export default function NewPage() {
  return <Guard role="student">{(me) => <NewForm me={me} />}</Guard>;
}
