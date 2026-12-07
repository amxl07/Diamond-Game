// The shell: who is signed in, the role's navigation and the routes. Every screen gets its data through call().
// One account across programmes: the Hackathon (routes under #/hk, src/hackathon) is loaded only for its people,
// and a person in both gets a switch in the account menu. The /hackathon page (D5-5) signs in with the Hackathon's
// name and opens the Hackathon, also for people who are in Diamond too.
import { useCallback, useEffect, useRef, useState, lazy, Suspense } from 'react';
import { call, hkCall, getTransport, ApiError, onHackathonPage, onSignInEnded } from './lib/api.js';
import { useRoute, ToastCtx } from './lib/hooks.js';
import { icons } from './components/icons.jsx';
import { Logo } from './components/Logo.jsx';
import { Loading, Problem, initials } from './components/ui.jsx';
import { MemberHome } from './screens/member/Home.jsx';
import { Steps } from './screens/member/Steps.jsx';
import { Board, Profile } from './screens/member/Board.jsx';
import { ScreenPage } from './screens/Screen.jsx';
import { NprPage } from './screens/Npr.jsx';
import { CoachHome } from './screens/coach/CoachHome.jsx';
import { Review } from './screens/coach/Review.jsx';
import { Gate, ReadinessTable } from './screens/coach/Gate.jsx';
import { MemberFile, Reports } from './screens/coach/MemberFile.jsx';
import { PartnerHome } from './screens/partner/PartnerHome.jsx';
import { AdminHome, People, Holding, IntegrityCases, Settings, Audit } from './screens/admin/Admin.jsx';
import { CaUpload, SignIn, SetPassword } from './screens/public/Public.jsx';
const HkApp = lazy(() => import('./hackathon/HkApp.jsx'));

const NAV = {
  member: [['', 'Home', 'home'], ['steps', 'Steps', 'steps'], ['npr', 'NPR', 'npr'], ['board', 'Board', 'board'], ['profile', 'Profile', 'profile']],
  coach: [['', 'Dashboard', 'queue'], ['readiness', 'Members', 'members'], ['reports', 'Measures', 'reports'], ['board', 'Board', 'board']],
  partner: [['', 'Members', 'members'], ['witness', 'To confirm', 'witness']],
  admin: [['', 'Overview', 'home'], ['people', 'People', 'people'], ['holding', 'CA statements', 'file', 'CA'], ['integrity', 'Integrity', 'shield'], ['settings', 'Settings', 'settings'], ['audit', 'Audit', 'audit'], ['reports', 'Measures', 'reports'], ['board', 'Board', 'board']]
};
const ROLE_NAME = { member: 'Member', coach: 'Coach', partner: 'Cluster partner', admin: 'Admin' };

function routeFor(me, parts) {
  const [a, b, c] = parts;
  const role = me.role;
  if (role === 'member') {
    if (!a) return <MemberHome />;
    if (a === 'steps') return <Steps />;
    if (a === 'screen' && b) return b === 'npr' ? <NprPage viewer="member" /> : <ScreenPage key={b} screenId={b} viewer="member" />;
    if (a === 'npr') return <NprPage viewer="member" />;
    if (a === 'board') return <Board viewer="member" />;
    if (a === 'profile') return <Profile />;
  }
  if (role === 'coach' || role === 'admin') {
    if (a === 'member' && b) return <MemberFile key={b} memberId={b} viewer={role} />;
    if (a === 'screen' && b && c) return <ScreenPage key={b + c} screenId={b} memberId={c} viewer={role} />;
    if (a === 'npr' && b) return <NprPage key={b} viewer={role} memberId={b} />;
    if (a === 'reports') return <Reports />;
    if (a === 'board') return <Board viewer={role} />;
  }
  if (role === 'coach') {
    if (!a) return <CoachHome />;
    if (a === 'review' && b) return <Review key={b} id={b} />;
    if (a === 'gate' && b) return <Gate key={b} id={b} />;
    if (a === 'readiness') return <ReadinessTable />;
  }
  if (role === 'partner') {
    if (!a) return <PartnerHome key="m" />;
    if (a === 'witness') return <PartnerHome key="w" tab="witness" />;
  }
  if (role === 'admin') {
    if (!a) return <AdminHome />;
    if (a === 'people') return <People />;
    if (a === 'holding') return <Holding />;
    if (a === 'integrity') return <IntegrityCases />;
    if (a === 'settings') return <Settings demoClock={me.demoClock} />;
    if (a === 'audit') return <Audit />;
  }
  return <div className="empty"><p>There is no such page for your role.</p><a href="#/">Go to your home</a></div>;
}

export default function App() {
  const route = useRoute();
  const [me, setMe] = useState(undefined); // undefined: checking, null: signed out
  const [err, setErr] = useState(null);
  const [toast, setToast] = useState(null);
  const [more, setMore] = useState(false);
  const timer = useRef(null);
  // A done toast goes after a few seconds; an error stays until it is closed, or the person moves to another page.
  const showToast = useCallback((text, bad) => { clearTimeout(timer.current); setToast({ text, bad }); if (!bad) timer.current = setTimeout(() => setToast(null), 4500); }, []);

  // The Hackathon's me first: it says whether the person is also in Diamond, so Diamond is asked only for its own
  // people (and, as before, for someone not signed in).
  const whoami = useCallback(async () => {
    setErr(null);
    let hk = null;
    try { hk = await hkCall('me', {}); } catch (e) { hk = null; }
    const inHk = hk && hk.role ? hk : null;
    if (hk && !hk.diamondRole) { setMe(inHk ? { name: hk.name, hk: inHk, diamond: false } : null); return; }
    try { setMe(Object.assign(await call('me', {}), { hk: inHk, diamond: true })); }
    catch (e) { if (e instanceof ApiError && e.code === 'auth') setMe(null); else { setErr(e); setMe(null); } }
  }, []);
  useEffect(() => { whoami(); }, [whoami]);
  useEffect(() => { setMore(false); setToast(t => (t && t.bad ? null : t)); }, [route]);
  // A sign-in that ended (12 hours, or 30 days when kept) shows the sign-in page here, on the same address.
  useEffect(() => onSignInEnded(() => { setMe(null); setErr(new ApiError('Sign in again to carry on where you were.', 'auth')); }), []);

  const parts = route.split('/').filter(Boolean);
  // Signing out also forgets the Hackathon's unsaved field drafts (Record.jsx), so the next person on a shared phone or
  // computer can't read them.
  const signOut = async () => {
    const t = await getTransport(); await t.logout();
    try { Object.keys(localStorage).filter(k => k.startsWith('hkdraft:')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* storage blocked */ }
    location.hash = '/'; setMe(null);
  };
  const toastEl = toast && <div className={'toast' + (toast.bad ? ' bad' : '')} role={toast.bad ? 'alert' : 'status'} onClick={() => setToast(null)}>{toast.bad ? icons.alert : icons.check}<span>{toast.text}</span>{toast.bad && <button type="button" className="toast-x" aria-label="Close the message">{icons.x}</button>}</div>;

  if (parts[0] === 'ca') return <ToastCtx.Provider value={showToast}><main className="bare"><CaUpload /></main>{toastEl}</ToastCtx.Provider>;
  const hkPage = onHackathonPage();
  if (parts[0] === 'set-password' && parts[1]) return <main className="bare"><SetPassword link={parts[1]} onIn={whoami} hk={hkPage} /></main>;
  if (me === undefined) return <main className="bare"><Loading what={hkPage ? 'the Hackathon' : 'the Diamond Game'} /></main>;
  if (!me) return <ToastCtx.Provider value={showToast}><main className="bare">{err && <Problem error={err} retry={whoami} />}<SignIn onIn={whoami} hk={hkPage} /></main>{toastEl}</ToastCtx.Provider>;
  if (me.hk && (parts[0] === 'hk' || !me.diamond || (hkPage && !parts[0]))) return (
    <ToastCtx.Provider value={showToast}>
      <Suspense fallback={<main className="bare"><Loading what="the Hackathon" /></main>}><HkApp me={me.hk} parts={parts[0] === 'hk' ? parts.slice(1) : []} both={me.diamond} signOut={signOut} refresh={whoami} /></Suspense>
      {toastEl}
    </ToastCtx.Provider>
  );

  const nav = NAV[me.role];
  const current = '/' + (parts[0] || '');
  const isOn = path => (path === '' ? !parts[0] : parts[0] === path) || (path === 'readiness' && ['member', 'screen', 'npr'].includes(parts[0]) && me.role === 'coach') || (path === '' && ['gate', 'review'].includes(parts[0]) && me.role === 'coach') || (path === 'people' && ['member', 'npr', 'screen'].includes(parts[0]) && me.role === 'admin') || (path === 'steps' && parts[0] === 'screen' && me.role === 'member');
  const phone = nav.length > 5 ? nav.slice(0, 4) : nav;
  const brand = <a className="brand" href="#/"><Logo onNavy /><b>Diamond Game</b></a>; // on the navy frame in both themes
  const meRow = <div className="me"><span className="avatar">{initials(me.name)}</span><span className="who"><b>{me.name}</b><span>{ROLE_NAME[me.role]}</span></span></div>;
  return (
    <ToastCtx.Provider value={showToast}>
      <a className="skip" href="#main" onClick={e => { e.preventDefault(); document.getElementById('main').focus(); }}>Skip to content</a>
      <div className="app">
        <aside className="side">
          {brand}
          <nav className="nav" aria-label="Main">
            {nav.map(([p, l, i]) => <a key={p} href={'#/' + p} aria-current={isOn(p) ? 'page' : undefined}>{icons[i]}{l}</a>)}
          </nav>
          {me.hk && <a className="switch" href="#/hk">Open the Hackathon</a>}
          <div className="me"><span className="avatar">{initials(me.name)}</span><span className="who"><b>{me.name}</b><span>{ROLE_NAME[me.role]}</span></span>
            <button className="iconbtn" onClick={signOut} aria-label="Sign out" title="Sign out">{icons.logout}</button></div>
        </aside>
        <header className="appbar">
          {brand}
          <button onClick={() => setMore(true)} aria-haspopup="dialog" aria-label={'Account: ' + me.name}><span className="avatar">{initials(me.name)}</span></button>
        </header>
        <main id="main" tabIndex={-1} key={current}>{routeFor(me, parts)}</main>
      </div>
      <nav className="tabs" aria-label="Main" style={{ gridTemplateColumns: `repeat(${phone.length + (nav.length > 5 ? 1 : 0)}, minmax(0, 1fr))` }}>
        {phone.map(([p, l, i, short]) => <a key={p} href={'#/' + p} aria-current={isOn(p) ? 'page' : undefined}>{icons[i]}<span>{short || l}</span></a>)}
        {nav.length > 5 && <button onClick={() => setMore(true)} aria-haspopup="dialog">{icons.more}<span>More</span></button>}
      </nav>
      {more && (
        <div className="sheet" onClick={e => { if (e.target === e.currentTarget) setMore(false); }}>
          <div role="dialog" aria-label="Account and more pages">
            <div className="grab" />
            {meRow}
            {nav.length > 5 && nav.slice(4).map(([p, l, i]) => <a key={p} href={'#/' + p}>{icons[i]} {l}</a>)}
            {me.hk && <a href="#/hk">{icons.steps} Open the Hackathon</a>}
            <button className="row" onClick={signOut}>{icons.logout} Sign out</button>
          </div>
        </div>
      )}
      {toastEl}
    </ToastCtx.Provider>
  );
}
