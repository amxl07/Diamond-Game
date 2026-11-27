// Public pages: the CA statement upload (no sign-in; a single-use code ties it to a reading), sign-in,
// and choosing a password from the link the Hub sends.
import { useEffect, useState } from 'react';
import { call, getTransport } from '../../lib/api.js';
import { useCall } from '../../lib/hooks.js';
import { readFile } from '../../lib/format.js';
import { Load, Field, useBusy } from '../../components/ui.jsx';
import { Mark } from '../../components/SealPath.jsx';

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
      <div className="signin-band" style={{ marginTop: 0 }}>
        <p className="row" style={{ gap: 10, margin: 0 }}><Mark /> <span className="serif" style={{ fontSize: 20, color: '#fff' }}>Diamond Game</span></p>
        <h1 style={{ color: '#fff', marginTop: 16 }}>Upload a CA statement</h1>
        <p>For chartered accountants. The business owner gave you a reference code. It works once and ties your statement to one financial year’s reading.</p>
      </div>
      {msg && msg.ok ? <div className="note brass" role="status"><p><strong>{msg.text}</strong></p></div> : (
        <Load q={q} what="the form">{info => (
          <form onSubmit={submit} className="box" style={{ maxWidth: 720 }}>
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
            <p className="help" style={{ marginTop: 12 }}>Nothing about the business is shown on this page. If the code doesn’t match, your statement is still kept and the Hub checks it with the owner.</p>
          </form>
        )}</Load>
      )}
    </div>
  );
}

const ROLE = { member: 'Members', coach: 'Coaches', partner: 'Cluster partners', admin: 'Hub admin' };
const OFFLINE = 'The server is not answering. Check your connection and try again.';

function Band({ title }) {
  return (
    <div className="signin-band" style={{ marginTop: 0 }}>
      <p className="row" style={{ gap: 10, margin: 0 }}><Mark /> <span className="serif" style={{ fontSize: 20, color: '#fff' }}>Diamond Game</span></p>
      <h1 style={{ color: '#fff', marginTop: 16, maxWidth: '20ch' }}>{title}</h1>
      <p>A twelve-month programme for owner-operators: seven seals, one evidence ledger, and a Business NPR that only counts what a CA has seen.</p>
    </div>
  );
}

function PasswordSignIn({ t, onIn }) {
  const [v, setV] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, run] = useBusy();
  const submit = e => {
    e.preventDefault(); setErr('');
    run(async () => { try { const r = await t.signIn(v.email, v.password); if (r.ok) onIn(); else setErr(r.error); } catch (x) { setErr(OFFLINE); } });
  };
  return (
    <form onSubmit={submit} className="box" style={{ maxWidth: 480 }}>
      <h2>Sign in</h2>
      <div className="formgrid">
        <Field label="Email" id="em" wide><input id="em" type="email" autoComplete="username" value={v.email} onChange={e => setV(Object.assign({}, v, { email: e.target.value }))} required /></Field>
        <Field label="Password" id="pw" wide><input id="pw" type="password" autoComplete="current-password" value={v.password} onChange={e => setV(Object.assign({}, v, { password: e.target.value }))} required /></Field>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <p className="help" style={{ marginTop: 12 }}>First time, or forgotten your password? Ask the Hub to send you a sign-in link.</p>
    </form>
  );
}

// Opened from the link the Hub sends (#/set-password/<link>). The link works once, for 7 days.
export function SetPassword({ link, onIn }) {
  const [v, setV] = useState({ password: '', again: '' });
  const [err, setErr] = useState('');
  const [busy, run] = useBusy();
  const submit = e => {
    e.preventDefault(); setErr('');
    if (v.password !== v.again) { setErr('The two passwords are different.'); return; }
    run(async () => {
      try { const r = await (await getTransport()).setPassword(link, v.password); if (r.ok) { location.hash = '/'; onIn(); } else setErr(r.error); } catch (x) { setErr(OFFLINE); }
    });
  };
  return (
    <div className="public">
      <Band title="Choose your password" />
      <form onSubmit={submit} className="box" style={{ maxWidth: 480 }}>
        <div className="formgrid">
          <Field label="New password (at least 10 characters)" id="np" wide><input id="np" type="password" autoComplete="new-password" minLength={10} value={v.password} onChange={e => setV(Object.assign({}, v, { password: e.target.value }))} required /></Field>
          <Field label="The same password again" id="na" wide><input id="na" type="password" autoComplete="new-password" value={v.again} onChange={e => setV(Object.assign({}, v, { again: e.target.value }))} required /></Field>
        </div>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save password and sign in'}</button>
      </form>
    </div>
  );
}

export function SignIn({ onIn }) {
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
    <div className="public">
      <Band title="The Freedom Sequence" />
      {t && t.mode === 'password' && <PasswordSignIn t={t} onIn={onIn} />}
      {t && t.mode !== 'password' && (
        <section>
          <h2>{t.mode === 'demo' ? 'Choose who to be' : 'Choose a test account'}</h2>
          <p className="sub" style={{ marginBottom: 18 }}>{t.mode === 'demo' ? 'This demo runs entirely in your browser on invented sample data. Changes stay in this browser until you reset.' : 'Development sign-in. The live site uses email and password.'}</p>
          {err && <p className="err">{err}</p>}
          {accts && Object.keys(ROLE).map(role => {
            const list = accts.filter(a => a.role === role);
            if (!list.length) return null;
            return (
              <div key={role} style={{ marginBottom: 20 }}>
                <h3>{ROLE[role]}</h3>
                <div className="accts">{list.map(a => <button key={a.id} onClick={() => pick(a.id)}><strong>{a.name}</strong><span>{a.label || a.email}</span></button>)}</div>
              </div>
            );
          })}
          {t.mode === 'demo' && <button className="btn sm quiet" onClick={() => t.reset()}>Reset the demo data</button>}
        </section>
      )}
      <p className="small" style={{ marginTop: 26 }}>Chartered accountant with a reference code? <a href="#/ca">Upload a CA statement</a>.</p>
    </div>
  );
}
