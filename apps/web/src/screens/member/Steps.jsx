// The programme as a sequence: Orientation, then six steps, each with its screens and its gate.
import { useCall } from '../../lib/hooks.js';
import { fmtDate } from '../../lib/format.js';
import { Head, Load, Pill } from '../../components/ui.jsx';

const screenState = s => {
  if (s.artefact) return s.artefact.status === 'Certified' ? s.artefact.result : s.artefact.result === 'Not Yet' && s.artefact.status === 'In progress' ? 'Not Yet' : s.artefact.status;
  return s.entries ? s.entries + (s.entries === 1 ? ' entry' : ' entries') : 'Not started';
};

export function Steps() {
  const q = useCall('steps', {});
  return (
    <>
      <Head title="Steps" sub="Orientation, then six steps in order. Each step ends at a gate, and each gate gives a seal." />
      <Load q={q} what="your steps">{list => (
        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }} className="stack">
          {list.map((st, i) => {
            const earned = st.gate && st.gate.status === 'Certified';
            const current = !earned && list.slice(0, i).every(x => x.gate && x.gate.status === 'Certified');
            return (
            <li key={st.step.id} className={'box stepcard' + (earned ? ' earned' : current ? ' current' : '')}>
              <span className="stepno" aria-hidden="true">{st.step.no === 0 ? 'O' : st.step.no}</span>
              <div>
              <div className="row between" style={{ alignItems: 'baseline' }}>
                <h2>{st.step.name}</h2>
                <span className="small mute">Months {st.step.months[0]}{st.step.months[1] !== st.step.months[0] ? '–' + st.step.months[1] : ''}</span>
              </div>
              <p className="sub" style={{ marginTop: 4 }}>{st.step.blurb}</p>
              {(
                <>
                  {st.carried && <p className="note" style={{ marginTop: 10 }}>Carried over from {st.engagement}. Finish it alongside this year’s work.</p>}
                  {st.step.id === 'O' && !st.carried && /^Year 1/.test(st.engagement) && list[1] && !/^Year 1/.test(list[1].engagement) && <p className="small mute" style={{ marginTop: 6 }}>From your first year. The Goal Card and Number Declared seal belong to year 1.</p>}
                  <ul className="ruled" style={{ marginTop: 12 }}>
                    {st.screens.map(s => (
                      <li key={s.id}>
                        <a className="grow" href={'#/screen/' + s.id} style={{ fontWeight: 600 }}>{s.title}</a>
                        <Pill>{s.id === 'npr' ? 'Open' : screenState(s)}</Pill>
                      </li>
                    ))}
                  </ul>
                  {st.gate && <p className="small row" style={{ marginTop: 12, gap: 8 }}><span>Gate: <strong>{st.gate.seal}</strong>, not before {fmtDate(st.gate.earliestDate)}</span><Pill>{st.gate.status === 'Certified' ? 'Earned' : st.gate.status}</Pill></p>}
                </>
              )}
              </div>
            </li>
            );
          })}
        </ol>
      )}</Load>
    </>
  );
}
