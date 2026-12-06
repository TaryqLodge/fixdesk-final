export type Status = 'Submitted' | 'In progress' | 'Resolved';
export type Priority = 'low' | 'normal' | 'high';
export const STATUSES: Status[] = ['Submitted', 'In progress', 'Resolved'];
export const PRIORITIES: Priority[] = ['low', 'normal', 'high'];

export type Me = {
  id: number; email: string; role: 'student' | 'staff'; residence_id: number; residence_name: string;
  room_id: number | null; room_label: string | null; csrf_token: string;
};
export type Category = { id: number; name: string };
export type Req = {
  id: number; user_id: number; category_id: number; title: string; description: string; status: Status;
  created_at: string; priority: Priority; category: string; room_label: string | null; residence_id: number; late: boolean;
};
export type History = { id: number; request_id: number; changed_by: number; old_status: string | null; new_status: string; changed_at: string };
export type ReqDetail = Req & { history: History[] };
export type Analytics = { submitted: number; in_progress: number; resolved: number; total: number; mean_resolution_hours: number | null };
export type CategorySetting = { category_id: number; name: string; default_priority: Priority };

export type FieldErrors = Record<string, string>;
export class ApiError extends Error {
  constructor(public status: number, message: string, public fields: FieldErrors = {}) { super(message); }
}

let csrf = '';
let authListener: ((status: 401 | 403) => void) | null = null;
export const setCsrf = (t: string) => { csrf = t; };
export const onAuthFailure = (fn: typeof authListener) => { authListener = fn; };

async function request<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const method = init.method ?? 'GET';
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = csrf;
  let res: Response;
  try {
    res = await fetch(path, { method, headers, credentials: 'include', cache: 'no-store', body: init.body === undefined ? undefined : JSON.stringify(init.body) });
  } catch {
    throw new ApiError(0, 'Network error. Check your connection and try again.');
  }
  if (res.ok) {
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }
  let message = `Request failed (${res.status}).`;
  const fields: FieldErrors = {};
  try {
    const j = await res.json();
    if (typeof j?.detail === 'string') message = j.detail;
    else if (Array.isArray(j?.detail)) {
      for (const d of j.detail) {
        const key = Array.isArray(d.loc) ? String(d.loc[d.loc.length - 1]) : 'form';
        fields[key] = String(d.msg ?? 'Invalid value');
      }
      message = 'Please fix the highlighted fields.';
    }
  } catch { /* non-JSON body */ }
  if ((res.status === 401 || res.status === 403) && path === '/api/me') authListener?.(res.status);
  else if (res.status === 401) authListener?.(401);
  throw new ApiError(res.status, message, fields);
}

const qs = (p: Record<string, string>) => {
  const s = new URLSearchParams(Object.entries(p).filter(([, v]) => v !== '')).toString();
  return s ? `?${s}` : '';
};

export const api = {
  me: () => request<Me>('/api/me'),
  categories: () => request<Category[]>('/api/categories'),
  requests: (f: { q: string; status: string; category_id: string }) => request<Req[]>(`/api/requests${qs(f)}`),
  create: (b: { title: string; description: string; category_id: number }) => request<Req>('/api/requests', { method: 'POST', body: b }),
  get: (id: number) => request<ReqDetail>(`/api/requests/${id}`),
  delete: (id: number) => request<void>(`/api/requests/${id}`, { method: 'DELETE' }),
  setStatus: (id: number, status: Status) => request<ReqDetail>(`/api/requests/${id}/status`, { method: 'PATCH', body: { status } }),
  analytics: () => request<Analytics>('/api/analytics'),
  settings: () => request<CategorySetting[]>('/api/settings/categories'),
  setPriority: (id: number, default_priority: Priority) => request<CategorySetting>(`/api/settings/categories/${id}`, { method: 'PATCH', body: { default_priority } }),
  event: (name: 'dashboard_view' | 'request_detail_view', request_id?: number) =>
    request<{ recorded: true }>('/api/events', { method: 'POST', body: request_id === undefined ? { name } : { name, request_id } }),
  logout: () => request<unknown>('/api/logout', { method: 'POST' }),
  csvUrl: '/api/exports/open.csv',
};

export const reqCode = (id: number) => `FD-${id}`;
export const nextStatus = (s: Status): Status | null => (s === 'Submitted' ? 'In progress' : s === 'In progress' ? 'Resolved' : null);
export const fmtDate = (s: string, time = false) =>
  new Date(s).toLocaleString(undefined, time ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short', year: 'numeric' });
