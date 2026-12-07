// Cluster partner (Stage 4 §1), in Steady: one next step (the run or loop review that has waited longest for their
// confirmation), then summary cards only (no staff names, no figures) and everything to confirm. Raw interview detail
// opens only for interviews they joined.
import { useState } from 'react';
import { ITEM_TYPES } from '@diamond/core/config/items.js';
import { useCall, useAct } from '../../lib/hooks.js';
import { fmtDate, fmtRupees } from '../../lib/format.js';
import { Load, Pill, Tabs, Empty, useBusy, Dialog, KV, greeting } from '../../components/ui.jsx';
import { NextStep } from '../../components/steady.jsx';

export function PartnerHome({ tab: initial }) {
  const q = useCall('partnerHome', {});
  const [tab, setTab] = useState(initial || 'members');
  const [open, setOpen] = useState(null);
  return (
    <Load q={q} what="your members">{d => {
      const pending = d.witness.filter(w => !w.readOnly);
      const next = [...pending].sort((a, b) => ((a.date || '') < (b.date || '') ? -1 : 1))[0]; // the oldest first
      return (
        <div className="home">
          <header className="home-head">
            <h1>{greeting()}, {d.name.split(' ')[0]}</h1>
            <p className="sub">Cluster partner. You see summaries of each member’s work, and confirm the runs and reviews you witnessed.</p>
          </header>
          {next ? (
            <NextStep title={`Confirm ${next.member}’s ${next.kind.toLowerCase()}`} why={next.summary + (next.date ? ', on ' + fmtDate(next.date) : '') + '.'}
              main={{ label: 'Open and confirm', onClick: () => setOpen(next) }} foot={pending.length > 1 ? (pending.length - 1) + ' more to confirm after it.' : null} />
          ) : <NextStep title="Nothing is waiting for you" why="Runs and loop reviews you witnessed show here for you to confirm." />}
          <Tabs value={tab} onChange={setTab} tabs={[['members', 'Members', 0], ['witness', 'To confirm', pending.length]]} />
          {tab === 'members' && (d.cards.length ? <div className="g2 top">{d.cards.map(c => <Card key={c.memberId} c={c} />)}</div> : <Empty>No members assigned to you yet. Their summaries show here once Admin assigns them.</Empty>)}
          {tab === 'witness' && (
            d.witness.length ? (
              <ul className="ruled box">
                {d.witness.map(w => (
                  <li key={w.id + (w.readOnly ? 'r' : '')}>
                    <div className="grow"><strong>{w.kind}</strong>: {w.summary}<div className="small mute">{w.member}{w.date ? ', ' + fmtDate(w.date) : ''}</div></div>
                    <button className={'btn sm ' + (w.readOnly ? 'quiet' : 'alt')} onClick={() => setOpen(w)}>{w.readOnly ? 'Read' : 'Open and confirm'}</button>
                  </li>
                ))}
              </ul>
            ) : <Empty>Nothing waiting for you. Runs and loop reviews to confirm show here.</Empty>
          )}
          {open && <ItemDialog w={open} onClose={() => setOpen(null)} reload={q.reload} />}
        </div>
      );
    }}</Load>
  );
}

function Card({ c }) {
  return (
    <article className="box">
      <div className="row between" style={{ alignItems: 'baseline' }}><h2 style={{ margin: 0 }}>{c.name}</h2><span className="small mute">Year {c.year}</span></div>
      <p className="small mute">{c.business}. Working on {c.stage}. {c.points} points.</p>
      {c.seals.length > 0 && <div className="row" style={{ gap: 6, margin: '8px 0' }}>{c.seals.map(s => <Pill key={s.seal} t="gold">{s.seal}</Pill>)}</div>}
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
                <div className="row" style={{ marginTop: 10 }}><button className="btn" disabled={busy}>{it.witness.required === 'partner_review' ? 'Mark reviewed' : 'I witnessed this'}</button></div>
              </form>
            )}
          </>
        );
      }}</Load>
    </Dialog>
  );
}
