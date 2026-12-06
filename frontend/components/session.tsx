'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, ApiError, onAuthFailure, setCsrf, type Me } from '@/lib/api';

type State = { kind: 'loading' } | { kind: 'anon' } | { kind: 'forbidden' } | { kind: 'error'; msg: string } | { kind: 'ready'; me: Me };
type Ctx = { state: State; reload: () => void; logout: () => Promise<void>; epoch: number };
const SessionCtx = createContext<Ctx | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [epoch, setEpoch] = useState(0);
  const load = useCallback(async () => {
    if (new URLSearchParams(window.location.search).get('auth_error') === 'not_provisioned') {
      setCsrf('');
      setState({ kind: 'forbidden' });
      return;
    }
    try {
      const me = await api.me();
      setCsrf(me.csrf_token);
      setState({ kind: 'ready', me });
    } catch (e) {
      setCsrf('');
      if (e instanceof ApiError && e.status === 401) setState({ kind: 'anon' });
      else if (e instanceof ApiError && e.status === 403) setState({ kind: 'forbidden' });
      else setState({ kind: 'error', msg: e instanceof Error ? e.message : 'Unknown error' });
    }
  }, []);
  const loadRef = useRef(load);
  useEffect(() => {
    onAuthFailure((s) => { setCsrf(''); setEpoch((n) => n + 1); setState(s === 401 ? { kind: 'anon' } : { kind: 'forbidden' }); });
    loadRef.current();
    const onFocus = () => {
      // Remove the previous user's UI before rechecking a session changed in another tab.
      // Keep the anonymous sign-in link mounted so focusing an iframe cannot
      // remove it between pointer-down and the browser opening its new tab.
      setState((current) => current.kind === 'ready' ? { kind: 'loading' } : current);
      loadRef.current();
    };
    window.addEventListener('focus', onFocus);
    return () => { onAuthFailure(null); window.removeEventListener('focus', onFocus); };
  }, []);
  const logout = useCallback(async () => {
    try { await api.logout(); } catch {
      setState({ kind: 'error', msg: 'Could not log out on the server. Check your connection and try again.' });
      return;
    }
    setCsrf(''); setEpoch((n) => n + 1); setState({ kind: 'anon' });
    window.location.assign('/login');
  }, []);
  return <SessionCtx.Provider value={{ state, reload: load, logout, epoch }}>{children}</SessionCtx.Provider>;
}

export function useSession() {
  const c = useContext(SessionCtx);
  if (!c) throw new Error('SessionProvider missing');
  return c;
}

/** Refetch on window focus plus finite polling (30s, max 20 times). */
export function useLive<T>(fetcher: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const ref = useRef(fetcher);
  ref.current = fetcher;
  const run = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try { setData(await ref.current()); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Unknown error'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    run();
    let polls = 0;
    const t = setInterval(() => { if (++polls > 20) clearInterval(t); else if (document.visibilityState === 'visible') run(true); }, 30000);
    const onFocus = () => run(true);
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(t); window.removeEventListener('focus', onFocus); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, error, loading, refresh: run, setData };
}
