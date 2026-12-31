import { useEffect, useRef, useState } from 'react';
import { AQUARIUM } from '../rules/house';
import { check, type Break } from '../rules/rules';
import type { Duty } from '../rules/week';
import { Chart } from './Chart';
import { DutyPanel, ShiftPanel } from './Panels';
import { Problems } from './Problems';
import { useRota } from './useRota';

/** What the planner is looking at: a shift, or one person on a shift. */
export type Selection = { shift: string; person?: string } | null;

export function App() {
  const { rota, note, canUndo, play, undo, restart } = useRota();
  const [selection, setSelection] = useState<Selection>(null);
  const problems = check(rota, AQUARIUM);

  // The panel answers what was pressed, so the keyboard and the screen follow it there.
  const panel = useRef<HTMLElement>(null);
  const started = useRef(false);
  useEffect(() => {
    started.current ||= selection !== null;
    if (started.current) panel.current?.querySelector('h2')?.focus();
  }, [selection]);

  const done: typeof play = (outcome, what) => {
    play(outcome, what);
    setSelection(null);
  };

  // Where a repair usually starts: the shift itself, or the person's last shift of the ones involved.
  const open = ({ person, shifts, rule }: Break) =>
    setSelection({ shift: shifts.at(-1)!, ...(person && rule !== 'cover' && { person }) });

  const duty: Duty | null = selection?.person ? { person: selection.person, shift: selection.shift } : null;

  return (
    <>
      <header>
        <p className="name">Slack Water</p>
        <p>Demo rota for the Saltmarsh Aquarium. The place and the people are invented.</p>
      </header>

      <main>
        <h1>Every broken rule says who, when and by how much.</h1>
        <div className="desk">
          <Chart house={AQUARIUM} rota={rota} problems={problems} selection={selection} onSelect={setSelection} />

          <aside ref={panel} aria-label="Repair the week">
            <div className="note" role="status">
              {note && <p>{note}</p>}
            </div>
            {canUndo && (
              <p className="history">
                <button type="button" onClick={() => (undo(), setSelection(null))}>
                  Undo
                </button>
                <button type="button" onClick={() => (restart(), setSelection(null))}>
                  Start again
                </button>
              </p>
            )}
            {selection === null && <Problems problems={problems} onOpen={open} />}
            {selection && !duty && (
              <ShiftPanel key={selection.shift} house={AQUARIUM} rota={rota} shiftId={selection.shift} onPlay={done} onClose={() => setSelection(null)} />
            )}
            {duty && (
              <DutyPanel key={duty.person + duty.shift} house={AQUARIUM} rota={rota} duty={duty} onPlay={done} onClose={() => setSelection(null)} />
            )}
          </aside>
        </div>
      </main>

      <footer>
        <p>
          This demo runs on Cloudflare. For production apps I use Supabase and Vercel.{' '}
          <a href="https://github.com/Bonasrs07/slack-water">Source code</a>
        </p>
      </footer>
    </>
  );
}
