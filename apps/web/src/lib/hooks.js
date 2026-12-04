import { useCallback, useEffect, useRef, useState, createContext, useContext } from 'react';
import { call, hkCall, ApiError } from './api.js';

// Hash routing: works on static hosting (Vercel) with no rewrite rules.
export function useRoute() {
  const read = () => (location.hash || '#').slice(1).replace(/^\//, '');
  const [route, setRoute] = useState(read());
  useEffect(() => { const on = () => { setRoute(read()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  return route;
}
export const go = path => { location.hash = '/' + path; };

// Load data from one backend function; reload() re-runs it after a change. callFn is Diamond's call or the
// Hackathon's hkCall (useHk below).
function useCallWith(callFn, fn, args, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const seq = useRef(0);
  const run = useCallback(async () => {
    const n = ++seq.current;
    setState(s => ({ data: s.data, error: null, loading: true }));
    try { const data = await callFn(fn, args); if (n === seq.current) setState({ data, error: null, loading: false }); }
    catch (e) { if (n === seq.current) setState({ data: null, error: e, loading: false }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fn, JSON.stringify(args), ...deps]);
  useEffect(() => { run(); }, [run]);
  return Object.assign({}, state, { reload: run });
}
export const useCall = (fn, args, deps) => useCallWith(call, fn, args, deps);
export const useHk = (fn, args, deps) => useCallWith(hkCall, fn, args, deps);

export const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

// Run a change, show what happened, then refresh. Errors from the backend are shown in its own words.
function useActWith(callFn) {
  const toast = useToast();
  return useCallback(async (fn, args, { ok, after } = {}) => {
    try { const r = await callFn(fn, args); if (ok) toast(typeof ok === 'function' ? ok(r) : ok); if (after) await after(r); return r; }
    catch (e) { toast(e instanceof ApiError ? e.message : 'Something went wrong: ' + e.message, true); return null; }
  }, [toast]);
}
export const useAct = () => useActWith(call);
export const useHkAct = () => useActWith(hkCall);
