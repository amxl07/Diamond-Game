// Public pages: the CA statement upload (no sign-in; a single-use code ties it to a reading), sign-in,
// and choosing a password from the link the Hub sends.
import { useEffect, useState } from 'react';
import { call, hkCall, getTransport } from '../../lib/api.js';
import { useCall } from '../../lib/hooks.js';
import { readFile } from '../../lib/format.js';
import { Load, Field, useBusy, initials } from '../../components/ui.jsx';
import { icons } from '../../components/icons.jsx';
import { Logo } from '../../components/Logo.jsx';

const Brand = () => <a className="brand" href="#/"><Logo /><b>Diamond Game</b></a>;
const PanelBrand = () => <a className="brand" href="#/"><Logo onNavy /></a>;

// The sign-in frame: a navy side with the Freedom Sequence logo that says what this is, and the form beside it (stacked on a phone). On /hackathon
// it carries the Hackathon's name (D5-5); Diamond's own page does not change.
// The client's three-stage journey (9 December 2026), on the Hackathon's sign-in. The Hackathon is the stage the
// person is in, so it is "now" (coral). On a phone the form comes first and the journey follows it.
const JOURNEY = [
  ['01', 'Foundation Course', 'Understand the System', 'Learn six core concepts to identify what holds your business back from profitability and growth.'],
  ['02', 'Hackathon', 'Implement the System', 'Complete nine practical missions to reduce operational inefficiencies and strengthen your business.', true],
  ['03', 'Diamond Certification', 'Transform Business Performance', 'Build disciplined systems, improve profit visibility, reduce owner dependency and achieve measurable improvement in your Net Profit Ratio.'],
];
const Journey = ({ phone }) => (
  <section className={'journey' + (phone ? ' on-phone' : '')} aria-label={phone ? 'Your 3-Stage Business Growth Journey' : undefined}>
    {phone && <h2>Your 3-Stage Business Growth Journey</h2>}
    <ol>
      {JOURNEY.map(([n, stage, title, text, now]) => (
        <li key={n} className={now ? 'now' : undefined} aria-current={now ? 'step' : undefined}>
          <span className="jn" aria-hidden="true">{n}</span>
          <div><p className="je">{stage}</p><p className="jt">{title}</p><p className="jd">{text}</p></div>
        </li>
      ))}
    </ol>
    <p className="jtag">More profit. Less dependence. Greater freedom.</p>
  </section>
);

function AuthFrame({ children, hk, title }) {
  useEffect(() => { if (hk) document.title = 'Be The Rod Hackathon'; }, [hk]);
  if (hk) return (
    <div className="auth hk">
      <aside className="auth-side">
        <PanelBrand />
        <h1>Your 3-Stage Business Growth Journey</h1>
        <p>Build a business that runs without depending on you every day.</p>
        <Journey />
      </aside>
      <div className="auth-main">{children}<Journey phone /></div>
    </div>
  );
  return (
    <div className="auth">
      <aside className="auth-side">
        <PanelBrand />
        <h1>{title}</h1>
        <p>A twelve-month programme for owner-operators. Your business, running without you.</p>
        <ul className="facts">
          <li><span>{icons.award}</span>Seven seals, earned at gates your coach decides</li>
          <li><span>{icons.ledger}</span>One evidence ledger that nothing can delete</li>
          <li><span>{icons.rupee}</span>A Business NPR that only counts what a CA has confirmed</li>
        </ul>
      </aside>
      <div className="auth-main">{children}</div>
    </div>
  );
}

export function CaUpload() {
  const q = useCall('caInfo', {});
  const [busy, run] = useBusy();
  const [v, setV] = useState({ code: '', caName: '', membershipNo: '', basis: '', statementDate: '', confirm: false });
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState(null);
  const set = (k, x) => setV(Object.assign({}, v, { [k]: x }));
  const submit = e => {
    e.preventDefault(); setMsg(null);
    run(async () => {
      try {
        if (!file) throw new Error('Choose the signed statement file.');
        const data = await readFile(file);
        const r = await call('caUpload', Object.assign({}, v, { file: { name: file.name, type: file.type, size: file.size, data } }));
        setMsg({ ok: true, text: r.message });
      } catch (err) { setMsg({ ok: false, text: err.message }); }
    });
  };
  return (
    <div className="public">
      <Brand />
      <h1>Upload a CA statement</h1>
      <p className="sub" style={{ marginBottom: 24 }}>For chartered accountants. The business owner gave you a reference code. It works once and ties your statement to one financial year’s reading.</p>
      {msg && msg.ok ? <div className="note good" role="status"><p><strong>{msg.text}</strong></p></div> : (
        <Load q={q} what="the form">{info => (
          <form onSubmit={submit} className="box">
            <div className="formgrid">
              <Field label="Reference code" id="cc"><input id="cc" type="text" value={v.code} onChange={e => set('code', e.target.value.toUpperCase())} placeholder="CA-XXXX-XXXX" autoComplete="off" required /></Field>
              <Field label="Statement date" id="sd"><input id="sd" type="date" value={v.statementDate} onChange={e => set('statementDate', e.target.value)} required /></Field>
              <Field label="Your name" id="cn"><input id="cn" type="text" value={v.caName} onChange={e => set('caName', e.target.value)} /></Field>
              <Field label="ICAI membership number" id="mn"><input id="mn" type="text" value={v.membershipNo} onChange={e => set('membershipNo', e.target.value)} required /></Field>
              <Field label="Basis" id="bs" wide><select id="bs" value={v.basis} onChange={e => set('basis', e.target.value)} required><option value="">Choose…</option>{info.bases.map(b => <option key={b}>{b}</option>)}</select></Field>
              <Field label={'Signed statement (PDF, JPG or PNG, up to ' + info.maxMb + ' MB)'} id="fl" wide><input id="fl" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setFile(e.target.files[0] || null)} required /></Field>
            </div>
            <div className="panel" style={{ margin: '4px 0 14px' }}>
              <p className="small">The statement must say:</p>
              <p style={{ fontStyle: 'italic' }}>{info.wording}</p>
              <label className="check"><input type="checkbox" checked={v.confirm} onChange={e => set('confirm', e.target.checked)} required /><span>My statement says this, and I signed it.</span></label>
            </div>
            {msg && !msg.ok && <p className="err" role="alert">{msg.text}</p>}
            <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send the statement'}</button>
            <p className="help" style={{ marginTop: 12 }}>Nothing about the business is shown on this page. If the code doesn’t match, your statement is still kept and the Community checks it with the owner.</p>
          </form>
        )}</Load>
      )}
    </div>
  );
}

const ROLE = { member: 'Members', coach: 'Coaches', partner: 'Cluster partners', admin: 'Community admin' };
const HK_ROLE = { owner: 'Hackathon owners', coach: 'Hackathon coaches', admin: 'Hackathon admin' };
const OFFLINE = 'The server is not answering. Check your connection and try again.';

// D5-5, on /hackathon only: a forgotten or first password, without asking the admin. The answer is the same for
// every email, so it says nothing about who is enrolled.
function EmailLink() {
  const [email, setEmail] = useState('');
  const [said, setSaid] = useState('');
  const [err, setErr] = useState('');
  const [busy, run] = useBusy();
  const submit = e => {
    e.preventDefault(); setErr(''); setSaid('');
    run(async () => { try { setSaid((await hkCall('requestSignInLink', { email })).message); } catch (x) { setErr(x.code === 'input' ? x.message : OFFLINE); } });
  };
  return (
    <form onSubmit={submit} className="sect" aria-labelledby="el-h">
      <h2 id="el-h" style={{ fontSize: 18 }}>First time, or forgotten your password?</h2>
      <p className="sub">We email you a link to choose a password. It works once, for 1 hour.</p>
      <Field label="Email" id="el-e" wide><input id="el-e" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required aria-describedby={err ? 'el-err' : said ? 'el-ok' : undefined} aria-invalid={err ? true : undefined} /></Field>
      {err && <p className="err" role="alert" id="el-err">{err}</p>}
      {said && <p className="note" role="status" id="el-ok"><span>{said}</span></p>}
      <button className="btn alt block" disabled={busy}>{busy ? 'Sending…' : 'Email me a sign-in link'}</button>
    </form>
  );
}

// HK-66, on /hackathon only: who sees what the owner writes, in place of a privacy notice. The server words it, with
// the support address once HK_SUPPORT_EMAIL is set. Nothing shows if it cannot be fetched.
function SignInNote() {
  const [text, setText] = useState('');
  useEffect(() => { hkCall('signInNote', {}).then(r => setText(r.text), () => {}); }, []);
  return text ? <p className="help" id="si-note" style={{ marginTop: 14 }}>{text}</p> : null;
}

function PasswordSignIn({ t, onIn, hk }) {
  const [v, setV] = useState({ email: '', password: '', remember: true });
  const [err, setErr] = useState('');
  const [busy, run] = useBusy();
  const submit = e => {
    e.preventDefault(); setErr('');
    run(async () => { try { const r = await t.signIn(v.email, v.password, v.remember); if (r.ok) onIn(); else setErr(r.error); } catch (x) { setErr(OFFLINE); } });
  };
  return (
    <form onSubmit={submit}>
      <h2>Sign in</h2>
      <p className="sub">{hk ? 'Use the email you were enrolled in the Hackathon with.' : 'Use the email the Community enrolled you with.'}</p>
      <div>
        <Field label="Email" id="em" wide><input id="em" type="email" autoComplete="username" value={v.email} onChange={e => setV(Object.assign({}, v, { email: e.target.value }))} required aria-describedby={err ? 'si-err' : undefined} aria-invalid={err ? true : undefined} /></Field>
        <Field label="Password" id="pw" wide><input id="pw" type="password" autoComplete="current-password" value={v.password} onChange={e => setV(Object.assign({}, v, { password: e.target.value }))} required aria-describedby={err ? 'si-err' : undefined} aria-invalid={err ? true : undefined} /></Field>
        <div className="field"><label className="check"><input type="checkbox" checked={v.remember} onChange={e => setV(Object.assign({}, v, { remember: e.target.checked }))} aria-describedby="si-rm" /><span>Keep me signed in on this device</span></label>
          <p className="help" id="si-rm">For 30 days. Untick it on a shared or office computer.</p></div>
      </div>
      {err && <p className="err" role="alert" id="si-err">{err}</p>}
      <button className="btn block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      {!hk && <p className="help" style={{ marginTop: 14 }}>First time, or forgotten your password? Ask the Community to send you a sign-in link.</p>}
    </form>
  );
}

// Opened from the link the Hub sends (#/set-password/<link>). The link works once, for 7 days.
export function SetPassword({ link, onIn, hk }) {
  const [v, setV] = useState({ password: '', again: '' });
  const [err, setErr] = useState('');
  const [busy, run] = useBusy();
  const submit = e => {
    e.preventDefault(); setErr('');
    if (v.password !== v.again) { setErr('The two passwords are different.'); return; }
    run(async () => {
      try { const r = await (await getTransport()).setPassword(link, v.password, hk); if (r.ok) { location.hash = '/'; onIn(); } else setErr(r.error); } catch (x) { setErr(OFFLINE); }
    });
  };
  return (
    <AuthFrame title={hk ? 'Welcome to the Be The Rod Hackathon' : 'Welcome to the Diamond Game'} hk={hk}>
      <form onSubmit={submit}>
        <h2>Choose your password</h2>
        <p className="sub">You’ll use it with your email to sign in from now on.</p>
        <div>
          <Field label="New password (at least 10 characters)" id="np" wide><input id="np" type="password" autoComplete="new-password" minLength={10} value={v.password} onChange={e => setV(Object.assign({}, v, { password: e.target.value }))} required /></Field>
          <Field label="The same password again" id="na" wide><input id="na" type="password" autoComplete="new-password" value={v.again} onChange={e => setV(Object.assign({}, v, { again: e.target.value }))} required /></Field>
        </div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn block" disabled={busy}>{busy ? 'Saving…' : 'Save password and sign in'}</button>
      </form>
    </AuthFrame>
  );
}

export function SignIn({ onIn, hk }) {
  const [t, setT] = useState(null);
  const [accts, setAccts] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { (async () => {
    const tr = await getTransport(); setT(tr);
    if (tr.mode === 'password') return;
    try { const r = await tr.accounts(); if (r.ok) setAccts(r.data); else setErr(r.error); } catch (e) { setErr('The server is not answering. Start it with npm run dev.'); }
  })(); }, []);
  const pick = async id => { const r = await t.login(id); if (r.ok) onIn(); else setErr(r.error); };
  return (
    <AuthFrame title={hk ? 'Be The Rod Hackathon' : 'Diamond Game'} hk={hk}>
      {t && t.mode === 'password' && <PasswordSignIn t={t} onIn={onIn} hk={hk} />}
      {t && t.mode !== 'password' && (
        <section>
          <h2>{t.mode === 'demo' ? 'Choose who to be' : 'Choose a test account'}</h2>
          <p className="sub">{t.mode === 'demo' ? 'This demo runs entirely in your browser on invented sample data. Changes stay in this browser until you reset.' : 'Development sign-in. The live site uses email and password.'}</p>
          {err && <p className="err">{err}</p>}
          {accts && [...Object.keys(ROLE).map(role => [role, ROLE[role], accts.filter(a => a.role === role), a => a.label]),
            ...Object.keys(HK_ROLE).map(role => ['hk_' + role, HK_ROLE[role], accts.filter(a => a.hkRole === role), a => a.hkLabel])].map(([key, title, list, label]) => {
            if (!list.length) return null;
            return (
              <div key={key} className="accts-group">
                <h3>{title}</h3>
                <div className="accts">{list.map(a => <button key={a.id} onClick={() => pick(a.id)}><span className="avatar">{initials(a.name)}</span><span><strong>{a.name}</strong><span className="l">{label(a) || a.email}</span></span>{icons.next}</button>)}</div>
              </div>
            );
          })}
          {t.mode === 'demo' && <p style={{ marginTop: 20 }}><button className="btn sm quiet" onClick={() => t.reset()}>Reset the demo data</button></p>}
        </section>
      )}
      {hk && t && <SignInNote />}
      {hk && t && <EmailLink />}
      {!hk && <p className="auth-foot">Chartered accountant with a reference code? <a href="#/ca">Upload a CA statement</a>.</p>}
    </AuthFrame>
  );
}
