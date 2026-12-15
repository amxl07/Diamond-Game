// The Hackathon shell (Be The Rod, Silver): the role's navigation and the routes under #/hk. It uses Diamond's
// design system, Steady (styles/app.css). Every screen reaches data through hkCall(). While the privacy notice is
// switched on, a person acknowledges it before anything else (HK-40); since 12 December 2026 it is off, and a note on
// the sign-in page says who sees what (HK-66). The account menu keeps what is switched on (Privacy.jsx).
import { useEffect, useState } from 'react';
import { icons } from '../components/icons.jsx';
import { Logo } from '../components/Logo.jsx';
import { initials } from '../components/ui.jsx';
import { useRoute } from '../lib/hooks.js';
import { setHkViewer } from '../lib/api.js';
import { hkHref, diamondHref } from './parts.jsx';
import { PrivacyGate, AccountPage, AccountLinks } from './Privacy.jsx';
import { OwnerHome, MissionPage, FoundationPage, CheckinPage } from './Owner.jsx';
import { setting } from '@diamond/hackathon/config/settings.js';
import { RecordPage } from './Record.jsx';
import { Scorecards, ScorecardPage } from './Scorecard.jsx';
import { Queue, ReviewPage, OwnersPage, OwnerFilePage, PatternsPage } from './Coach.jsx';
import { AdminHome, PeoplePage, SettingsPage, AuditPage, ErasurePage, EmailsPage, PilotPage } from './Admin.jsx';

// The owner's Scorecards tab shows only while owners see the scorecard (HK-55).
const NAV = {
  owner: [['', 'Home', 'home'], ['mission', 'Mission', 'steps'], ...(setting('scorecard.ownerSees') ? [['scorecards', 'Scorecards', 'target']] : []), ['foundation', 'Foundation', 'calendar']],
  coach: [['', 'Queue', 'queue'], ['owners', 'Owners', 'members'], ['patterns', 'Patterns', 'reports']],
  admin: [['', 'Overview', 'home'], ['people', 'People', 'people'], ['owners', 'Owners', 'members'], ['pilot', 'Pilot', 'board'], ['patterns', 'Patterns', 'reports'], ['emails', 'Emails', 'bell'], ['erasure', 'Erasure', 'shield'], ['settings', 'Settings', 'settings'], ['audit', 'Audit', 'audit']],
};
const ROLE_NAME = { owner: 'Owner', coach: 'Coach', admin: 'Administrator' };
// Pages under another page in the navigation: a review is part of the queue, an owner's file of Owners, the check-in
// of the home.
const PARENT = { review: '', record: 'mission', scorecard: 'scorecards', owner: 'owners', checkin: '', day1: 'foundation' };

function page(me, p) {
  const [a, b, c, d] = p;
  if (a === 'account') return <AccountPage me={me} />;
  if (me.role === 'owner') {
    if (!a) return <OwnerHome />;
    if (a === 'mission') return <MissionPage key={b || 'current'} missionId={b} />;
    if (a === 'record' && b) return <RecordPage key={b + c} recordId={b} instance={c ? Number(c) : undefined} viewer="owner" />;
    if (a === 'foundation' || a === 'day1') return <FoundationPage />; // day1: links from before the rename
    if (a === 'checkin' && setting('checkin.enabled')) return <CheckinPage />;
    if (a === 'scorecards' && setting('scorecard.ownerSees')) return <Scorecards />;
    if (a === 'scorecard' && b && setting('scorecard.ownerSees')) return <ScorecardPage key={b} stage={b} viewer="owner" />;
  }
  if (me.role === 'coach' || me.role === 'admin') {
    if (a === 'owners') return <OwnersPage viewer={me.role} />;
    if (a === 'owner' && b) return <OwnerFilePage key={b} ownerId={b} viewer={me.role} />;
    if (a === 'record' && b && c) return <RecordPage key={b + c + d} ownerId={b} recordId={c} instance={d ? Number(d) : undefined} viewer={me.role} />;
    if (a === 'scorecard' && b && c) return <ScorecardPage key={b + c} ownerId={b} stage={c} viewer={me.role} />;
    if (a === 'patterns') return <PatternsPage />;
  }
  if (me.role === 'coach') {
    if (!a) return <Queue />;
    if (a === 'review' && b) return <ReviewPage key={b} submissionId={b} />;
  }
  if (me.role === 'admin') {
    if (!a) return <AdminHome />;
    if (a === 'people') return <PeoplePage />;
    if (a === 'settings') return <SettingsPage />;
    if (a === 'audit') return <AuditPage />;
    if (a === 'erasure') return <ErasurePage />;
    if (a === 'emails') return <EmailsPage />;
    if (a === 'pilot') return <PilotPage />;
  }
  return <div className="empty"><p>There is no such page for your role.</p><a href={hkHref('')}>Go to your home</a></div>;
}

export default function HkApp({ me, parts, both, signOut, refresh }) {
  const route = useRoute();
  const [more, setMore] = useState(false);
  useEffect(() => { setMore(false); }, [route]);
  useEffect(() => { document.title = 'Be The Rod Hackathon'; return () => { document.title = 'Diamond Game'; }; }, []); // D5-6: the page says where it is
  setHkViewer(me.role); // HK-38: an owner's screens show refusals without their rule IDs
  if (me.privacy && !me.privacy.acknowledgedAt) return <div className="hk"><main className="bare" id="hkmain"><PrivacyGate onDone={refresh} signOut={signOut} /></main></div>;
  const nav = NAV[me.role];
  const here = PARENT[parts[0]] ?? parts[0] ?? '';
  const isOn = path => (path === 'owners' && parts[0] === 'owner') || here === path;
  const phone = nav.length > 5 ? nav.slice(0, 4) : nav;
  const sub = me.role === 'owner' ? me.business : ROLE_NAME[me.role];
  // On the navy frame in both themes; the phone header has the short name.
  const brand = name => <a className="brand" href={hkHref('')}><Logo onNavy /><b>{name}</b></a>;
  const switchTo = both && <a className="switch" href={diamondHref()}>Open the Diamond Game</a>;
  return (
    <div className="hk">
      <a className="skip" href="#hkmain" onClick={e => { e.preventDefault(); document.getElementById('hkmain').focus(); }}>Skip to content</a>
      <div className="app">
        <aside className="side">
          {brand('Be The Rod Hackathon')}
          <nav className="nav" aria-label="Main">
            {nav.map(([p, l, i]) => <a key={p} href={hkHref(p)} aria-current={isOn(p) ? 'page' : undefined}>{icons[i]}{l}</a>)}
          </nav>
          {switchTo}
          <nav className="acct" aria-label="Your account"><AccountLinks me={me} /></nav>
          <div className="me"><span className="avatar">{initials(me.name)}</span><span className="who"><b>{me.name}</b><span>{sub}</span></span>
            <button className="iconbtn" onClick={signOut} aria-label="Sign out" title="Sign out">{icons.logout}</button></div>
        </aside>
        <header className="appbar">
          {brand('Be The Rod')}
          <button onClick={() => setMore(true)} aria-haspopup="dialog" aria-label={'Account: ' + me.name}><span className="avatar">{initials(me.name)}</span></button>
        </header>
        <main id="hkmain" tabIndex={-1} key={parts.join('/')}>{page(me, parts)}</main>
      </div>
      <nav className="tabs" aria-label="Main" style={{ gridTemplateColumns: `repeat(${phone.length + (nav.length > 5 ? 1 : 0)}, minmax(0, 1fr))` }}>
        {phone.map(([p, l, i]) => <a key={p} href={hkHref(p)} aria-current={isOn(p) ? 'page' : undefined}>{icons[i]}<span>{l}</span></a>)}
        {nav.length > 5 && <button onClick={() => setMore(true)} aria-haspopup="dialog">{icons.more}<span>More</span></button>}
      </nav>
      {more && (
        <div className="sheet" onClick={e => { if (e.target === e.currentTarget) setMore(false); }}>
          <div role="dialog" aria-label="Account and more pages">
            <div className="grab" />
            <div className="me"><span className="avatar">{initials(me.name)}</span><span className="who"><b>{me.name}</b><span>{sub}</span></span></div>
            {nav.length > 5 && nav.slice(4).map(([p, l, i]) => <a key={p} href={hkHref(p)}>{icons[i]} {l}</a>)}
            <AccountLinks me={me} sheet />
            {both && <a href={diamondHref()}>{icons.home} Open the Diamond Game</a>}
            <button className="row" onClick={signOut}>{icons.logout} Sign out</button>
          </div>
        </div>
      )}
    </div>
  );
}
