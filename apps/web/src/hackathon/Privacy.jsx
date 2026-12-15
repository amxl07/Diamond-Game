// The privacy set on screen (D5-4): the notice every Hackathon person acknowledges before anything else (HK-40), and
// the account page that keeps it reachable, with the owner's "Download my data" (HK-41), "Ask to erase my data"
// (HK-42) and the reminder emails switch (HK-5). Since 12 December 2026 the notice, the download and the erasure request
// are switched off (HK-66, a note on the sign-in page instead): each shows only while its setting is on, and the
// account page keeps the owner's reminder emails.
import { useState } from 'react';
import { useHk, useHkAct } from '../lib/hooks.js';
import { fmtWhen } from '../lib/format.js';
import { Head, Load, Field, Dialog, Pill, useBusy } from '../components/ui.jsx';
import { icons } from '../components/icons.jsx';
import { hkHref, saveJson, On } from './parts.jsx';
import { setting } from '@diamond/hackathon/config/settings.js';

function Notice({ n }) {
  return (
    <div className="notice">
      {n.sections.map(s => <p key={s.heading}><b>{s.heading}</b> {s.body}</p>)}
    </div>
  );
}

// HK-40: shown once per version, before anything else in the Hackathon.
export function PrivacyGate({ onDone, signOut }) {
  const q = useHk('privacyNotice', {});
  const act = useHkAct();
  const [busy, run] = useBusy();
  return (
    <Load q={q} what="the privacy notice">{n => (
      <section className="box gate" aria-labelledby="pn-h">
        <h1 id="pn-h">{n.title}</h1>
        <p className="sub">Please read this before you start. It is always in your account menu.</p>
        <Notice n={n} />
        <div className="row" style={{ marginTop: 18 }}>
          <button className="btn" disabled={busy} onClick={() => run(() => act('acknowledgePrivacy', {}, { after: onDone }))}>{busy ? 'Saving…' : n.button}</button>
          <button className="btn quiet" onClick={signOut}>Sign out</button>
        </div>
      </section>
    )}</Load>
  );
}

// The account menu's entries, in the sidebar and in the phone's account sheet.
export function AccountLinks({ me, sheet }) {
  const act = useHkAct();
  const download = () => act('exportMyData', {}, { ok: 'Downloaded your data', after: saveJson });
  const cls = sheet ? undefined : 'switch', owner = me.role === 'owner';
  return (
    <>
      {setting('privacy.notice') && <a className={cls} href={hkHref('account')}>{sheet && icons.shield}{sheet && ' '}Privacy notice</a>}
      {owner && !setting('privacy.notice') && <a className={cls} href={hkHref('account')}>{sheet && icons.bell}{sheet && ' '}Email reminders</a>}
      {owner && setting('privacy.ownerExport') && <button className={sheet ? 'row' : cls} onClick={download}>{sheet && icons.file}{sheet && ' '}Download my data</button>}
      {owner && setting('erasure.onRequest') && <a className={cls} href={hkHref('account')}>{sheet && icons.x}{sheet && ' '}Ask to erase my data</a>}
    </>
  );
}

export function AccountPage({ me }) {
  const notice = setting('privacy.notice'), owner = me.role === 'owner';
  return (
    <>
      {notice ? <Head title="Your data and privacy" sub={owner ? 'The privacy notice, your emails and your data.' : 'The privacy notice you acknowledged.'} />
        : <Head title="Your account" sub={owner ? 'The emails the programme sends you.' : 'Nothing to set here.'} />}
      {notice && <NoticeBox />}
      {owner && <Reminders on={me.reminders} />}
      {owner && <MyData />}
    </>
  );
}

function NoticeBox() {
  const q = useHk('privacyNotice', {});
  return (
    <>
      <Load q={q} what="the privacy notice">{n => (
        <section className="box" aria-labelledby="pn-h">
          <div className="card-head"><h2 id="pn-h">{n.title}</h2>{n.acknowledgedAt && <span>Read {fmtWhen(n.acknowledgedAt)}</span>}</div>
          <Notice n={n} />
        </section>
      )}</Load>
    </>
  );
}

// HK-5: the owner turns the reminder emails off or on. Service emails always go.
function Reminders({ on: initial }) {
  const [on, setOn] = useState(initial !== false);
  const act = useHkAct();
  const [busy, run] = useBusy();
  const flip = e => { const next = e.target.checked; run(() => act('setReminders', { on: next }, { ok: next ? 'Turned reminders on' : 'Turned reminders off', after: r => setOn(r.reminders) })); };
  return (
    <section className="box sect">
      <h2>Emails</h2>
      <label className="check"><input type="checkbox" checked={on} disabled={busy} onChange={flip} aria-describedby="rm-h" /><span>Email me reminders</span></label>
      <p className="small mute" id="rm-h">Two days before a resubmission window closes{setting('checkin.enabled') ? ', and on the last day of a week with no check-in' : ''}. Invites, your coach's feedback, a new mission and anything about your data always come.</p>
    </section>
  );
}

function MyData() {
  const download = setting('privacy.ownerExport'), erase = setting('erasure.onRequest');
  return (download || erase) && <MyDataBoxes download={download} erase={erase} />;
}
function MyDataBoxes({ download, erase }) {
  const q = useHk('myErasure', {});
  const act = useHkAct();
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState('');
  const [busy, run] = useBusy();
  const ask = e => { e.preventDefault(); run(() => act('requestErasure', { note }, { ok: 'Asked to erase your data', after: () => { setAsking(false); q.reload(); } })); };
  return (
    <div className="g2 sect">
      {download && <section className="box">
        <h2>Download my data</h2>
        <p>Everything you wrote in the Hackathon, as one file, private fields included.</p>
        <button className="btn alt" onClick={() => act('exportMyData', {}, { ok: 'Downloaded your data', after: saveJson })}>{icons.file} Download my data</button>
      </section>}
      {erase && <section className="box">
        <h2>Ask to erase my data</h2>
        <Load q={q} what="your request">{({ request: r }) => (r && ['Requested', 'Scheduled'].includes(r.status) ? (
          <p className="note"><span>You asked on <On d={r.requestedAt.slice(0, 10)} />. {r.status === 'Scheduled' ? <>It will be erased on {fmtWhen(r.eraseAt)}.</> : <>We do it by <On d={r.dueBy} />, and email you 48 hours before.</>}</span></p>
        ) : (
          <>
            <p>We erase what you wrote within 30 days and email you 48 hours before. A short record that something happened, with none of your words, is kept for one year.</p>
            {r?.status === 'Cancelled' && <p className="small mute">Your last request was cancelled.</p>}
            <button className="btn quiet" onClick={() => setAsking(true)}>Ask to erase my data</button>
          </>
        ))}</Load>
      </section>}
      {asking && (
        <Dialog title="Ask to erase your data?" onClose={() => setAsking(false)}>
          <form onSubmit={ask}>
            <p>After the erasure your missions, check-ins and scorecards are gone for good, and you leave the Hackathon. Download a copy first if you want one.</p>
            <Field label="A note for the programme team (optional)" id="er-n" wide><textarea id="er-n" value={note} onChange={e => setNote(e.target.value)} /></Field>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn bad" disabled={busy}>{busy ? 'Asking…' : 'Ask to erase my data'}</button>
              <button type="button" className="btn quiet" onClick={() => setAsking(false)}>Keep my data</button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  );
}

export const ErasureStatus = ({ s }) => <Pill t={s === 'Scheduled' ? 'bad' : s === 'Requested' ? 'wait' : ''}>{s}</Pill>;
