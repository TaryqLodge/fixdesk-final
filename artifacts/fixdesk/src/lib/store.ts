import { useEffect, useState, useSyncExternalStore } from 'react';
import seedJson from '../seed-data.json';

export type Residence = { id: number; name: string };
export type Room = { id: number; residence_id: number; label: string };
export type User = { id: number; residence_id: number; room_id: number | null; email: string; role: string };
export type Category = { id: number; name: string };
export type Status = 'Submitted' | 'In progress' | 'Resolved';
export type MaintenanceRequest = {
  id: number; user_id: number; category_id: number; title: string; description: string; status: string; created_at: string;
};
export type StatusHistory = {
  id: number; request_id: number; changed_by: number; old_status: string | null; new_status: string; changed_at: string;
};
type Seed = {
  residences: Residence[]; rooms: Room[]; users: User[]; categories: Category[];
  requests: MaintenanceRequest[]; status_history: StatusHistory[];
};

export const seed = seedJson as unknown as Seed;
export const STATUSES: Status[] = ['Submitted', 'In progress', 'Resolved'];
export const nextStatus = (s: string): Status | null => {
  const i = STATUSES.indexOf(s as Status);
  return i >= 0 && i < 2 ? STATUSES[i + 1] : null;
};

const KEY = 'fixdesk.local.v1';
const SESSION_KEY = 'fixdesk.session.v1';
type Local = { requests: MaintenanceRequest[]; status_history: StatusHistory[] };
type Snapshot = { ok: true; local: Local } | { ok: false; error: string };

let cache: Snapshot | null = null;
let raw: string | null | undefined;
const listeners = new Set<() => void>();

function read(): Snapshot {
  let r: string | null;
  try { r = localStorage.getItem(KEY); } catch { return { ok: false, error: 'Browser storage is unavailable in this window.' }; }
  if (cache && r === raw) return cache;
  raw = r;
  try {
    const p = r ? JSON.parse(r) : { requests: [], status_history: [] };
    if (!Array.isArray(p.requests) || !Array.isArray(p.status_history)) throw new Error();
    cache = { ok: true, local: p };
  } catch {
    cache = { ok: false, error: 'Saved demo data on this device could not be read.' };
  }
  return cache;
}
const emit = () => listeners.forEach((l) => l());
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => { if (e.key === KEY || e.key === SESSION_KEY || e.key === null) emit(); });
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };

function write(local: Local): string | null {
  try { localStorage.setItem(KEY, JSON.stringify(local)); } catch {
    return 'Could not save to this browser’s storage (it may be full or blocked). Nothing was saved.';
  }
  emit();
  return null;
}

export function resetLocal(): string | null {
  try { localStorage.removeItem(KEY); } catch { return 'Storage is blocked; could not reset.'; }
  emit(); return null;
}

export type Enriched = MaintenanceRequest & {
  current: Status; category: string; author?: User; room?: Room; history: StatusHistory[]; local: boolean;
};

export function useData() {
  const snap = useSyncExternalStore(subscribe, read, read);
  // brief first-paint load so the skeleton state is real, not instant flashes on every nav
  const [ready, setReady] = useState(loadedOnce);
  useEffect(() => { if (!ready) { const t = setTimeout(() => { loadedOnce = true; setReady(true); }, 350); return () => clearTimeout(t); } return undefined; }, [ready]);
  if (!ready) return { state: 'loading' as const };
  if (!snap.ok) return { state: 'error' as const, error: snap.error };
  const { local } = snap;
  const history = [...seed.status_history, ...local.status_history];
  const all: Enriched[] = [...seed.requests, ...local.requests].map((r) => {
    const h = history.filter((x) => x.request_id === r.id).sort((a, b) => a.changed_at.localeCompare(b.changed_at) || a.id - b.id);
    const author = seed.users.find((u) => u.id === r.user_id);
    const last = local.status_history.filter((x) => x.request_id === r.id).at(-1);
    return {
      ...r, history: h, author, local: local.requests.some((l) => l.id === r.id),
      current: (last?.new_status ?? r.status) as Status,
      category: seed.categories.find((c) => c.id === r.category_id)?.name ?? 'Other',
      room: seed.rooms.find((x) => x.id === author?.room_id),
    };
  }).sort((a, b) => b.created_at.localeCompare(a.created_at));
  return { state: 'ready' as const, all, local };
}
let loadedOnce = false;

const maxId = (xs: { id: number }[]) => xs.reduce((m, x) => Math.max(m, x.id), 0);

export function createRequest(local: Local, input: { user_id: number; category_id: number; title: string; description: string }) {
  const now = new Date().toISOString();
  const id = Math.max(maxId(seed.requests), maxId(local.requests)) + 1;
  const req: MaintenanceRequest = { id, ...input, status: 'Submitted', created_at: now };
  const h: StatusHistory = {
    id: Math.max(maxId(seed.status_history), maxId(local.status_history)) + 1,
    request_id: id, changed_by: input.user_id, old_status: null, new_status: 'Submitted', changed_at: now,
  };
  const err = write({ requests: [...local.requests, req], status_history: [...local.status_history, h] });
  return err ? { error: err } : { id };
}

export function advance(local: Local, r: Enriched, staffId: number) {
  const actor = seed.users.find((u) => u.id === staffId);
  const owner = seed.users.find((u) => u.id === r.user_id);
  if (actor?.role !== 'staff' || actor.residence_id !== owner?.residence_id) return 'Only staff from this residence can update this request.';
  const fresh = read();
  if (!fresh.ok) return fresh.error;
  local = fresh.local;
  const current = local.status_history.filter((h) => h.request_id === r.id).at(-1)?.new_status ?? r.status;
  if (current !== r.current) return 'This request has changed. Please try again.';
  const to = nextStatus(current);
  if (!to) return 'This request is already resolved and cannot change.';
  const h: StatusHistory = {
    id: Math.max(maxId(seed.status_history), maxId(local.status_history)) + 1,
    request_id: r.id, changed_by: staffId, old_status: r.current, new_status: to, changed_at: new Date().toISOString(),
  };
  return write({ ...local, status_history: [...local.status_history, h] });
}

// Demo session (not authentication)
export function useSession() {
  const get = () => { try { return localStorage.getItem(SESSION_KEY) ?? ''; } catch { return ''; } };
  const v = useSyncExternalStore(subscribe, get, get);
  const id = Number(v) || 1001;
  const user = seed.users.find((u) => u.id === id) ?? seed.users.find((u) => u.id === 1001);
  const set = (uid: number) => { try { localStorage.setItem(SESSION_KEY, String(uid)); } catch { /* session stays in memory */ } emit(); };
  return { user, set };
}

export const reqCode = (id: number) => `FD-${id}`;
export const fmtDate = (s: string, time = false) =>
  new Date(s).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}) });
