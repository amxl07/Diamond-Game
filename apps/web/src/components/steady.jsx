// Steady's building blocks (docs/design/STEADY.md, Components), shared by both programmes. Each takes plain props,
// renders real elements, and says its state in words for screen readers. Their look is in styles/app.css.
import { icons } from './icons.jsx';

// An action: { label, href } is a link, { label, onClick, disabled } a button.
function Act({ a, cls }) {
  if (!a) return null;
  if (a.href) return <a className={cls} href={a.href}>{a.label}</a>;
  return <button type="button" className={cls} onClick={a.onClick} disabled={a.disabled}>{a.label}</button>;
}

// 1. The next-step panel: the next thing in plain words, one line on why, a coral main button and an outlined second
// one. `aside` holds a Ring. At most one per screen. `badge` sits beside the heading (a status pill), `children` go
// between the line and the buttons, and `foot` is a quiet line under them (a date). The class `lift` turns it into a
// white card over the navy header on a phone (the Hackathon's mission card); it stays a navy panel from 960 px.
export function NextStep({ title, why, main, second, aside, badge, children, foot, className, level = 2 }) {
  const H = 'h' + level;
  return (
    <section className={'nextstep' + (className ? ' ' + className : '')}>
      <div className="ns-body">
        {badge ? <div className="ns-head"><H>{title}</H>{badge}</div> : <H>{title}</H>}
        {why && <p>{why}</p>}
        {children}
        {(main || second) && <div className="row"><Act a={main} cls="btn coral" /><Act a={second} cls="btn alt" /></div>}
        {foot && <p className="ns-foot">{foot}</p>}
      </div>
      {aside && <div className="ns-aside">{aside}</div>}
    </section>
  );
}

// 2. A progress ring: `value` of `total` in the middle, a label and a line of context beside it.
export function Ring({ value, total, label, note, size = 132 }) {
  const w = 12, r = (size - w) / 2, c = 2 * Math.PI * r, mid = size / 2;
  const part = total > 0 ? Math.min(1, Math.max(0, value / total)) : 0;
  return (
    <div className="ring">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${value} of ${total}${label ? ' ' + label.toLowerCase() : ''}`}>
        <circle className="ring-track" cx={mid} cy={mid} r={r} strokeWidth={w} />
        {part > 0 && <circle className="ring-arc" cx={mid} cy={mid} r={r} strokeWidth={w} strokeDasharray={`${part * c} ${c}`} transform={`rotate(-90 ${mid} ${mid})`} />}
        <text className="ring-fig" x={mid} y={mid + 2} textAnchor="middle">{value}</text>
        <text className="ring-of" x={mid} y={mid + 24} textAnchor="middle">of {total}</text>
      </svg>
      {(label || note) && <p className="ring-lbl">{label && <b>{label}</b>}{note && <span>{note}</span>}</p>}
    </div>
  );
}

// 3. A segmented bar: one segment per point, coral when done.
export function SegBar({ done, total, label }) {
  return (
    <div className="segbar" role="img" aria-label={`${done} of ${total}${label ? ' ' + label : ''}`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < done ? 'on' : undefined} />)}
    </div>
  );
}

// 4. Check rows: <CheckRows><CheckRow state="done" title="…">what goes under it</CheckRow>…</CheckRows>.
// state: done (a navy circle with a white tick), now (open now: a coral ring), later (a grey ring).
const ROW_WORDS = { done: 'done', now: 'open now', later: 'later' };
export const CheckRows = ({ children }) => <ul className="checkrows">{children}</ul>;
export function CheckRow({ state = 'later', title, children }) {
  return (
    <li className={'checkrow ' + state}>
      <span className="cr-st" aria-hidden="true">{state === 'done' && icons.check}</span>
      <div>
        <h3>{title}<span className="sr"> ({ROW_WORDS[state]})</span></h3>
        {children}
      </div>
    </li>
  );
}

// 5. The rod: a vertical line of stops, coral up to the current one.
// stops: [{ title, sub, when, state: 'done' | 'now' | 'later', href, cp }] (cp: a checkpoint, a smaller node), and
// { heading } between them for a group's name (the Hackathon's months). `when` says the state in words ("Earned 7 Aug").
const ROD_WORDS = { done: 'done', now: 'current', later: 'later' };
export function Rod({ stops, label }) {
  const cur = stops.findIndex(s => !s.heading && s.state !== 'done');
  const upTo = cur < 0 ? stops.length - 1 : cur; // the line is coral up to here
  return (
    <ol className="rodline" aria-label={label}>
      {stops.map((s, i) => {
        const lit = i < upTo ? ' lit' : '';
        if (s.heading) return <li key={'h' + i} className={'rl-head' + lit}><h3>{s.heading}</h3></li>;
        const t = s.href ? <a href={s.href}>{s.title}</a> : s.title;
        return (
          <li key={i} className={(s.state || 'later') + (s.cp ? ' cp' : '') + lit}>
            <span className="rl-node" aria-hidden="true" />
            <span className="rl-t"><b>{t}<span className="sr"> ({ROD_WORDS[s.state || 'later']})</span></b>{s.sub && <small>{s.sub}</small>}</span>
            {s.when && <span className="rl-when">{s.when}</span>}
          </li>
        );
      })}
    </ol>
  );
}

// The rod on a phone: one numbered dot per stop on a horizontal line. stops: [{ n, title, state }].
export function RodDots({ stops, label }) {
  const cur = stops.findIndex(s => s.state !== 'done');
  const lit = stops.length > 1 ? Math.round(((cur < 0 ? stops.length - 1 : cur) / (stops.length - 1)) * 100) : 0;
  return (
    <ol className="roddots" aria-label={label} style={{ '--lit': lit }}>
      {stops.map((s, i) => (
        <li key={i} className={s.state || 'later'}>
          <span className="rd-dot" aria-hidden="true">{s.n ?? i + 1}</span>
          <span className="sr">{s.title || s.n || i + 1} ({ROD_WORDS[s.state || 'later']})</span>
        </li>
      ))}
    </ol>
  );
}

// 6. A stat pair: two figures in one card. items: [{ value, of, label, note }] (of: "3 of 7").
export function StatPair({ items }) {
  return (
    <section className="statpair">
      {items.map((x, i) => (
        <div key={i}>
          <b className="sp-fig">{x.value}{x.of != null && <small> of {x.of}</small>}</b>
          <span className="sp-lbl">{x.label}</span>
          {x.note && <span className="sp-note">{x.note}</span>}
        </div>
      ))}
    </section>
  );
}

// 7. "Do this now": something the person should do now, never an error. A short bold line, a line of context and a
// navy button.
export function DoNow({ title, why, action, icon = icons.clock }) {
  return (
    <section className="donow">
      <span className="dn-ic" aria-hidden="true">{icon}</span>
      <p className="dn-body"><b>{title}</b>{why && <span>{why}</span>}</p>
      <Act a={action} cls="btn navy" />
    </section>
  );
}
