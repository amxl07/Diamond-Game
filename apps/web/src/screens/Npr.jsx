// Business NPR (Stage 4 §2): the reading chain. Members enter figures and one-offs; coaches confirm the method and
// enter the CA-confirmed figure; Admin manages codes and chains. Every rupee is whole paise; ratios cut, never rounded.
import { useState } from 'react';
import { useCall, useAct } from '../lib/hooks.js';
import { fmtRupees, parseRupees, paiseToInput, fmtDate } from '../lib/format.js';
import { Head, Load, Pill, KV, Ladder, useBusy, Field, Empty, Dialog } from '../components/ui.jsx';
import { ItemForm, Uploader, FileChips, summaryOf } from '../components/items.jsx';

export function NprPage({ viewer, memberId }) {
  const q = useCall(viewer === 'admin' ? 'chainAdmin' : 'npr', { memberId });
  const back = viewer === 'member' ? null : viewer === 'admin' ? ['people', 'People'] : ['member/' + memberId, 'Member file'];
  return (
    <Load q={q} what="the NPR chain">{d => (
      <>
        <Head title={viewer === 'member' ? 'Business NPR' : 'Business NPR: ' + d.member.name} back={back}
          sub="Adjusted profit ÷ revenue excluding GST, cut to two decimals. Improved means at least +1.00 on the previous reading. Credit needs that year’s Cycle Closed seal." />
        <NprBody d={d} viewer={viewer} reload={q.reload} memberId={d.member.id} />
      </>
    )}</Load>
  );
}

function NprBody({ d, viewer, reload, memberId }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [adding, setAdding] = useState(false);
  const [ending, setEnding] = useState(false);
  const cur = d.chains[d.chains.length - 1];
  const active = d.readings.filter(r => r.status === 'Active');
  const canStart = viewer === 'member' && d.next && (d.next.role === 'Baseline' || d.next.open) && !active.some(r => r.fy === d.next.fy && r.chainId === (cur && cur.id));
  return (
    <div className="stack">
      <section className="g3">
        <div className="box stat"><span className="lbl">Improvements credited</span><span className="big">{d.credited}<span className="mute" style={{ fontSize: '.5em' }}> of 3</span></span><span className="small mute">Witness Leader needs three, with three Cycle Closed seals.</span></div>
        <div className="box stat"><span className="lbl">Baseline</span><span className="big">{cur && cur.baselineNpr != null ? cur.baselineNprText : '–'}</span><span className="small mute">{cur ? 'FY ' + cur.baselineFy + ', chain ' + cur.no : 'No chain'}</span></div>
        <div className="box stat"><span className="lbl">Next reading</span><span className="big" style={{ fontSize: 30 }}>{d.next ? 'FY ' + d.next.fy : '–'}</span><span className="small mute">{d.next ? (d.next.role === 'Baseline' ? 'Your baseline' : d.next.open ? 'Open now, due ' + fmtDate(d.next.due) : 'Opens after 31 March') : cur ? 'Chain ' + cur.status.toLowerCase() : ''}</span></div>
      </section>

      {d.chains.map(c => <ChainLine key={c.id} c={c} viewer={viewer} reload={reload} />)}

      {canStart && (adding ? <ReadingForm fy={d.next.fy} role={d.next.role} onDone={() => { setAdding(false); reload(); }} onCancel={() => setAdding(false)} />
        : <button className="btn" onClick={() => setAdding(true)} style={{ alignSelf: 'flex-start' }}>Enter the FY {d.next.fy} {d.next.role === 'Baseline' ? 'baseline ' : ''}reading</button>)}

      <h2 className="sect">Readings</h2>
      {!d.readings.length && <Empty>{viewer === 'member' ? 'No readings yet. Your baseline is the first.' : 'No readings yet. The member enters the baseline first.'}</Empty>}
      {[...d.readings].reverse().map(r => <Reading key={r.id} r={r} chain={d.chains.find(c => c.id === r.chainId)} viewer={viewer} reload={reload} />)}

      {viewer === 'admin' && cur && !['Ended', 'Completed'].includes(cur.status) && (
        <section className="note bad">
          <p><strong>End the chain for falsified evidence.</strong> Use only after an integrity finding. The chain ends; a new one starts from a fresh baseline.</p>
          <button className="btn sm alt" onClick={() => setEnding(true)}>End the chain</button>
          {ending && <ReasonDialog title="End the chain" label="The falsification finding" onClose={() => setEnding(false)} onSubmit={reason => run(async () => { if (await act('endChainFalsified', { memberId, reason }, { ok: 'Chain ended.' })) { setEnding(false); reload(); } })} busy={busy} />}
        </section>
      )}
    </div>
  );
}

function ChainLine({ c, viewer, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [pay, setPay] = useState('');
  return (
    <section className="box">
      <div className="row between"><h3 style={{ margin: 0 }}>Chain {c.no}</h3><Pill>{c.status}</Pill></div>
      <KV rows={[['Baseline year', 'FY ' + c.baselineFy], ['Baseline NPR', c.baselineNpr != null ? c.baselineNprText : 'Not posted yet'], ['Agreed owner pay', c.agreedOwnerPay != null ? fmtRupees(c.agreedOwnerPay) : 'Not set yet'],
        ['Improvements credited', c.improvementsCredited + ' of 3'], ['Opened', fmtDate(c.openedOn)], c.closedOn && ['Closed', fmtDate(c.closedOn)], c.endedReason && ['Why it ended', c.endedReason]].filter(Boolean)} />
      {viewer === 'coach' && c.agreedOwnerPay == null && !['Running', 'Completed', 'Ended'].includes(c.status) && (
        <form className="row" style={{ marginTop: 12 }} onSubmit={e => { e.preventDefault(); const p = parseRupees(pay); if (p == null) return; run(async () => { if (await act('setAgreedOwnerPay', { chainId: c.id, amount: p }, { ok: 'Agreed owner pay set.' })) reload(); }); }}>
          <label className="sr" htmlFor={'pay' + c.id}>Agreed owner pay for the year</label>
          <input id={'pay' + c.id} type="text" inputMode="decimal" placeholder="Agreed owner pay, ₹ a year" value={pay} onChange={e => setPay(e.target.value)} style={{ flex: '1 1 220px' }} />
          <button className="btn sm" disabled={busy || parseRupees(pay) == null}>Set agreed owner pay</button>
        </form>
      )}
    </section>
  );
}

function Reading({ r, chain, viewer, reload }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [edit, setEdit] = useState(false);
  const [addOne, setAddOne] = useState(false);
  const [dlg, setDlg] = useState(null);
  const [ca, setCa] = useState('');
  const f = r.figures;
  const a = r.artefact;
  const open = r.status === 'Active' && r.result === 'Not posted' && (!a || a.status === 'In progress');
  const memberEdit = viewer === 'member' && open;
  return (
    <article className={'box' + (r.status === 'Superseded' ? ' item superseded' : '')}>
      <div className="row between" style={{ alignItems: 'baseline' }}>
        <h3 style={{ margin: 0 }}>FY {r.fy} <span className="h-note">{r.role}, version {r.version}{r.chainNo > 1 ? ', chain ' + r.chainNo : ''}</span></h3>
        <div className="row" style={{ gap: 8 }}><span className="big" style={{ fontSize: 32 }}>{r.npr}</span><Pill>{r.word}</Pill></div>
      </div>
      {r.changeText && r.changeText !== '–' && <p className="small mute">Change on the previous reading: {r.changeText} points.</p>}
      {a && <div style={{ margin: '10px 0' }}><Ladder status={a.status} round={a.round} result={a.result} /></div>}
      {a && a.result === 'Not Yet' && a.status === 'In progress' && <p className="note bad"><strong>Not Yet.</strong> {a.coachNote}</p>}
      {r.guidance && r.guidance.map((g, i) => <p key={i} className="warn">{g}</p>)}
      {edit ? <ReadingForm r={r} onDone={() => { setEdit(false); reload(); }} onCancel={() => setEdit(false)} /> : (
        <div className="split" style={{ marginTop: 12 }}>
          <div>
            <KV rows={[
              ['Revenue excluding GST', fmtRupees(r.revenue)], ['Reported after-tax profit', fmtRupees(r.reportedProfit)], ['Owner pay booked', fmtRupees(r.ownerPayBooked)],
              ['Agreed owner pay', f.agreed != null ? fmtRupees(f.agreed) : 'Not set'], ['Owner pay adjustment', fmtRupees(f.ownerAdj)],
              ['One-off losses added back', fmtRupees(f.losses)], ['One-off gains taken out', fmtRupees(f.gains)],
              ['Adjusted profit, declared', <strong key="d">{fmtRupees(f.declaredAdj)}</strong>], ['NPR declared', r.nprDeclaredText],
              r.caConfirmedAdj != null && ['Adjusted profit, CA-confirmed', <strong key="c">{fmtRupees(r.caConfirmedAdj)}</strong>], ['NPR that counts', <strong key="n">{r.npr}</strong>]
            ].filter(Boolean)} />
            <FileChips files={r.fileList} />
          </div>
          <div className="stack">
            {r.caRequired ? (
              <div className="panel" style={{ padding: 14 }}>
                <p className="f">CA statement</p>
                <p className="small mute">Needed because: {(r.caReasons || []).join(', ')}.</p>
                {r.caReceivedOn ? <p className="small">Received {fmtDate(r.caReceivedOn)}{r.caDaysLate ? ', ' + r.caDaysLate + ' days late' : ', on time'}.</p> : (
                  <>
                    {r.caCodeActive && <p>Code for your CA: <strong className="num" style={{ fontSize: 18, letterSpacing: '.04em' }}>{r.caCode}</strong></p>}
                    <p className={'small' + (r.overdue ? ' err' : '')}>Due {fmtDate(r.caDue)}{r.overdue ? ', overdue' : ''}. Your CA uploads it at <a href="#/ca">the CA statement page</a> with this code. The code works once.</p>
                  </>
                )}
                {r.caFile && viewer !== 'member' && <FileChips files={[{ id: r.caFile.id, name: 'CA statement' }]} />}
                {r.caFile && <p className="tiny mute">{r.caFile.basis}, dated {fmtDate(r.caFile.statementDate)}{r.caFile.caName ? ', ' + r.caFile.caName : ''}, ICAI {r.caFile.membershipNo}.</p>}
              </div>
            ) : <p className="small mute">No CA statement needed for this reading.</p>}
            <div>
              <p className="f">One-off items</p>
              {r.oneoffs.length ? (
                <ul className="ruled">
                  {r.oneoffs.map(o => <li key={o.id} className="small"><span className="grow">{summaryOf('oneoff', o.data)}. {o.data.reason}{o.late ? ' (late)' : ''}</span><span className="num">{o.data.kind === 'Gain' ? '−' : '+'}{fmtRupees(o.data.amount)}</span><FileChips files={o.files} /></li>)}
                </ul>
              ) : <p className="small mute">None declared.</p>}
              {memberEdit && (addOne ? <ItemForm type="oneoff" screen="npr" extra={{ readingId: r.id }} onDone={() => { setAddOne(false); reload(); }} onCancel={() => setAddOne(false)} title="Declare a one-off item" />
                : <button className="btn sm alt" style={{ marginTop: 8 }} onClick={() => setAddOne(true)}>Declare a one-off</button>)}
            </div>
          </div>
        </div>
      )}
      <div className="row" style={{ marginTop: 14 }}>
        {memberEdit && !edit && <button className="btn sm quiet" onClick={() => setEdit(true)}>Edit figures</button>}
        {memberEdit && !edit && <button className="btn sm" disabled={busy} onClick={() => run(async () => { if (await act('submitReading', { readingId: r.id }, { ok: 'Submitted for review.' })) reload(); })}>Submit for review</button>}
        {viewer === 'member' && a && a.status === 'Ready for review' && <button className="btn sm alt" disabled={busy} onClick={() => run(async () => { if (await act('withdrawArtefact', { id: a.id }, { ok: 'Withdrawn.' })) reload(); })}>Withdraw</button>}
        {viewer === 'coach' && a && a.status === 'Ready for review' && <a className="btn sm" href={'#/review/' + a.id}>Open the review</a>}
        {viewer === 'coach' && r.status === 'Active' && r.caReceivedOn && r.caConfirmedAdj == null && (
          <form className="row" onSubmit={e => { e.preventDefault(); const p = parseRupees(ca); if (p == null) return; run(async () => { if (await act('enterCaFigure', { readingId: r.id, amount: p }, { ok: x => (x.result ? 'Entered. Result: ' + x.result + '.' : 'Entered.') })) reload(); }); }}>
            <label className="sr" htmlFor={'ca' + r.id}>CA-confirmed adjusted profit</label>
            <input id={'ca' + r.id} type="text" inputMode="decimal" placeholder="CA-confirmed adjusted profit, ₹" value={ca} onChange={e => setCa(e.target.value)} />
            <button className="btn sm" disabled={busy || parseRupees(ca) == null}>Enter the CA figure</button>
          </form>
        )}
        {(viewer === 'coach' || viewer === 'admin') && r.status === 'Active' && r.result === 'Not posted' && <button className="btn sm quiet" onClick={() => setDlg('restate')}>Restate</button>}
        {viewer === 'admin' && r.status === 'Active' && r.caRequired && !r.caReceivedOn && <button className="btn sm quiet" disabled={busy} onClick={() => run(async () => { if (await act('reissueCode', { readingId: r.id }, { ok: x => 'New code ' + x.code + '. The old one no longer works.' })) reload(); })}>Reissue CA code</button>}
        {viewer === 'admin' && r.status === 'Active' && !r.caRequired && <button className="btn sm quiet" disabled={busy} onClick={() => run(async () => { if (await act('requireCa', { readingId: r.id }, { ok: 'A CA statement is now required. A code was issued.' })) reload(); })}>Require a CA statement</button>}
      </div>
      {dlg === 'restate' && <ReasonDialog title={'Restate FY ' + r.fy} label="Why is it being restated?" help="The current version is kept as Superseded. The new version needs CA confirmation." onClose={() => setDlg(null)} busy={busy}
        onSubmit={why => run(async () => { if (await act('restateReading', { readingId: r.id, why }, { ok: x => 'Restated. New CA code ' + x.code + '.' })) { setDlg(null); reload(); } })} />}
    </article>
  );
}

function ReadingForm({ r, fy, role, onDone, onCancel }) {
  const act = useAct();
  const [busy, run] = useBusy();
  const [v, setV] = useState({ revenue: r ? paiseToInput(r.revenue) : '', reportedProfit: r ? paiseToInput(r.reportedProfit) : '', ownerPayBooked: r ? paiseToInput(r.ownerPayBooked) : '' });
  const [files, setFiles] = useState(r ? r.fileList || [] : []);
  const [err, setErr] = useState('');
  const set = (k, x) => setV(Object.assign({}, v, { [k]: x }));
  const submit = e => {
    e.preventDefault(); setErr('');
    const p = {}; for (const k of Object.keys(v)) { p[k] = parseRupees(v[k]); if (p[k] == null) { setErr('Enter every amount, like 3,65,00,000 or 36500000.00. A loss is written with a minus sign.'); return; } }
    run(async () => { if (await act('saveReading', Object.assign({ id: r ? r.id : undefined, fy: r ? r.fy : fy, files: files.map(x => x.id) }, p), { ok: 'Reading saved.' })) onDone(); });
  };
  return (
    <form className="formcard" onSubmit={submit}>
      <h3>{r ? 'Edit FY ' + r.fy : 'FY ' + fy + (role === 'Baseline' ? ', your baseline' : '')}</h3>
      <p className="help">From the books for the financial year (April to March). Revenue excludes GST. Profit is after tax.</p>
      <div className="formgrid">
        <Field label="Revenue excluding GST" id="rv"><input id="rv" type="text" inputMode="decimal" value={v.revenue} onChange={e => set('revenue', e.target.value)} required /></Field>
        <Field label="Reported after-tax profit" id="rp"><input id="rp" type="text" inputMode="decimal" value={v.reportedProfit} onChange={e => set('reportedProfit', e.target.value)} required /></Field>
        <Field label="Owner pay booked in the accounts" id="op"><input id="op" type="text" inputMode="decimal" value={v.ownerPayBooked} onChange={e => set('ownerPayBooked', e.target.value)} required /></Field>
        <Uploader files={files} onChange={setFiles} screen="npr" />
      </div>
      <p className="help">Declare one-off gains and losses after saving. Each needs evidence.</p>
      {err && <p className="err">{err}</p>}
      <div className="row"><button className="btn" disabled={busy}>Save reading</button><button type="button" className="btn quiet" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

export function ReasonDialog({ title, label, help, onClose, onSubmit, busy }) {
  const [t, setT] = useState('');
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); onSubmit(t); }}>
        <label className="f" htmlFor="rsn">{label}</label>
        {help && <p className="help">{help}</p>}
        <textarea id="rsn" value={t} onChange={e => setT(e.target.value)} required rows={3} />
        <div className="row" style={{ marginTop: 12 }}><button className="btn" disabled={busy}>Confirm</button><button type="button" className="btn quiet" onClick={onClose}>Cancel</button></div>
      </form>
    </Dialog>
  );
}
