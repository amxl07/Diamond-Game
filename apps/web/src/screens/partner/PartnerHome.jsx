// Cluster partner (Stage 4 §1): summary cards only (no staff names, no figures), plus the runs and loop reviews
// waiting for their confirmation. Raw interview detail opens only for interviews they joined.
import { useState } from 'react';
import { ITEM_TYPES } from '@diamond/core/config/items.js';
import { useCall, useAct } from '../../lib/hooks.js';
import { fmtDate, fmtRupees } from '../../lib/format.js';
import { Head, Load, Pill, Tabs, Empty, useBusy, Dialog, KV } from '../../components/ui.jsx';

export function PartnerHome({ tab: initial }) {
  const q = useCall('partnerHome', {});
  const [tab, setTab] = useState(initial || 'members');
  const [open, setOpen] = useState(null);
  return (
    <Load q={q} what="your members">{d => {
      const pending = d.witness.filter(w => !w.readOnly);
      return (
        <>
          <Head title={d.name} sub="Cluster partner. You see summaries of each member’s work, and confirm the runs and reviews you witnessed." />
          <Tabs value={tab} onChange={setTab} tabs={[['members', 'Members', 0], ['witness', 'To confirm', pending.length]]} />
          {tab === 'members' && (d.cards.length ? <div className="g2">{d.cards.map(c => <Card key={c.memberId} c={c} />)}</div> : <Empty>No members assigned to you.</Empty>)}
          {tab === 'witness' && (
            d.witness.length ? (
              <ul className="ruled">
                {d.witness.map(w => (
                  <li key={w.id + (w.readOnly ? 'r' : '')}>
                    <div className="grow"><strong>{w.kind}</strong>: {w.summary}<div className="small mute">{w.member}{w.date ? ', ' + fmtDate(w.date) : ''}</div></div>
                    <button className={'btn sm ' + (w.readOnly ? 'quiet' : 'brass')} onClick={() => setOpen(w)}>{w.readOnly ? 'Read' : 'Open and confirm'}</button>
                  </li>
                ))}
              </ul>
            ) : <Empty>Nothing waiting for you.</Empty>
          )}
          {open && <ItemDialog w={open} onClose={() => setOpen(null)} reload={q.reload} />}
        </>
      );
    }}</Load>
  );
}

function Card({ c }) {
  return (
    <article className="box">
      <div className="row between" style={{ alignItems: 'baseline' }}><h2 style={{ margin: 0 }}>{c.name}</h2><span className="small mute">Year {c.year}</span></div>
      <p className="small mute">{c.business}. Working on {c.stage}. {c.points} points.</p>
      {c.seals.length > 0 && <div className="row" style={{ gap: 6, margin: '8px 0' }}>{c.seals.map(s => <Pill key={s.seal} t="brass">{s.seal}</Pill>)}</div>}
      <KV rows={[
        ['Anchor', c.anchor ? <span key="a"><em>{c.anchor.phrase}</em>{c.anchor.locked ? '' : ' (not locked yet)'}{c.anchor.issues.length ? <span className="small mute"> Explains: {c.anchor.issues.join('; ')}</span> : null}</span> : null],
        ['Workflow', c.flow ? c.flow.workflow + (c.flow.frozen ? ', frozen' : '') : null],
        ['Failure groups', c.flow && c.flow.groups.length ? c.flow.groups.map(g => g.name + ' (' + g.events + ')').join(', ') : null],
        ['Seats', c.authority.length ? c.authority.map(a => a.step + ': ' + a.seat).join('; ') : null],
        ['Loops', c.rhythm.length ? c.rhythm.map(l => l.signal + ', reviewed ' + l.reviewDay + ', ' + l.deviations + ' deviations').join('; ') : null],
        ['Business NPR', c.npr.length ? c.npr.map(n => 'FY ' + n.fy + ': ' + n.word).join('; ') : null]
      ]} />
    </article>
  );
}

function ItemDialog({ w, onClose, reload }) {
  const q = useCall('partnerItem', { id: w.id });
  const act = useAct();
  const [busy, run] = useBusy();
  const [note, setNote] = useState('');
  return (
    <Dialog title={w.kind + ', ' + w.member} onClose={onClose} wide>
      <Load q={q} what="the entry">{it => {
        const def = ITEM_TYPES[it.type];
        return (
          <>
            <KV rows={def.fields.filter(f => f.t !== 'ref' && f.t !== 'refs' && it.data[f.k] !== undefined && it.data[f.k] !== '' && it.data[f.k] !== null).map(f => { const x = it.data[f.k]; return [f.l, f.t === 'date' ? fmtDate(x) : f.t === 'money' ? fmtRupees(x) : typeof x === 'boolean' ? (x ? 'Yes' : 'No') : Array.isArray(x) ? x.join('; ') : String(x)]; })} />
            {it.statements.length > 0 && <><h3 className="sect">Verbatim sentences</h3>{it.statements.map((s, i) => <blockquote key={i} style={{ fontStyle: 'italic', margin: '6px 0' }}>“{s}”</blockquote>)}</>}
            {!w.readOnly && it.witness && !it.witness.confirmed && (
              <form style={{ marginTop: 16 }} onSubmit={e => { e.preventDefault(); run(async () => { if (await act('confirmWitness', { id: it.id, note }, { ok: 'Confirmed. Thank you.' })) { onClose(); reload(); } }); }}>
                <p className="small">{it.witness.required === 'partner_review' ? 'Confirm you reviewed this loop summary with the member.' : 'Confirm you saw this run happen as logged.'}</p>
                <label className="f" htmlFor="wn">Note (optional)</label>
                <input id="wn" type="text" value={note} onChange={e => setNote(e.target.value)} />
                <div className="row" style={{ marginTop: 10 }}><button className="btn brass" disabled={busy}>{it.witness.required === 'partner_review' ? 'Mark reviewed' : 'I witnessed this'}</button></div>
              </form>
            )}
          </>
        );
      }}</Load>
    </Dialog>
  );
}
