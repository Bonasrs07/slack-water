import { isAllowed, possibleSwaps, takeOff, tryMove, whoCanReplace, whoCanTake, type Option, type Outcome } from '../rules/moves';
import { clock, shiftName, type Duty, type House, type Rota, type Shift } from '../rules/week';
import { Flag } from './Flag';

interface PanelProps {
  house: House;
  rota: Rota;
  onPlay: (outcome: Outcome, what: string) => void;
  onClose: () => void;
}

const shiftOf = (house: House, id: string) => house.shifts.find((shift) => shift.id === id)!;
const nameOf = (house: House, id: string) => house.people.find((person) => person.id === id)!.name;

function Title({ children, shift, onClose }: { children: string; shift: Shift; onClose: () => void }) {
  return (
    <div className="title">
      <h2 tabIndex={-1}>{children}</h2>
      <p>
        {clock(shift.start)} to {clock(shift.end)}
        {shift.diver && (
          <>
            , with a feeding dive <Flag label="needs a diver" />
          </>
        )}
      </p>
      <button type="button" onClick={onClose}>
        Back to the list
      </button>
    </div>
  );
}

/** Someone clicked a shift: who is there, and who could join. */
export function ShiftPanel({ house, rota, shiftId, onPlay, onClose }: PanelProps & { shiftId: string }) {
  const shift = shiftOf(house, shiftId);
  const there = rota.filter((duty) => duty.shift === shiftId).map(({ person }) => nameOf(house, person));
  return (
    <section>
      <Title shift={shift} onClose={onClose}>
        {shiftName(shift)}
      </Title>
      <p>
        {there.length === 0 ? 'Nobody is' : `${there.join(' and ')} ${there.length === 1 ? 'is' : 'are'}`} on this shift. It needs{' '}
        {shift.needs}.
      </p>
      <Options
        heading="Who can take it"
        verb="Add"
        options={whoCanTake(rota, shiftId, house)}
        describe={({ person }) => nameOf(house, person)}
        onPick={({ outcome, person }) => onPlay(outcome, `${nameOf(house, person)} takes ${shiftName(shift)}.`)}
      />
    </section>
  );
}

/** Someone clicked a person's shift: take it off, hand it over or trade it. */
export function DutyPanel({ house, rota, duty, onPlay, onClose }: PanelProps & { duty: Duty }) {
  const shift = shiftOf(house, duty.shift);
  const name = nameOf(house, duty.person);
  return (
    <section>
      <Title shift={shift} onClose={onClose}>
        {`${name}, ${shiftName(shift)}`}
      </Title>
      <p>
        <button
          type="button"
          onClick={() => onPlay(tryMove(rota, takeOff(duty), house), `${name} is off ${shiftName(shift)}. The place is open.`)}
        >
          Take {name.split(' ')[0]} off this shift
        </button>
      </p>
      <Options
        heading="Who can take it over"
        verb="Hand over"
        options={whoCanReplace(rota, duty, house)}
        describe={({ person }) => nameOf(house, person)}
        onPick={({ outcome, person }) => onPlay(outcome, `${nameOf(house, person)} takes ${shiftName(shift)} from ${name}.`)}
      />
      <Options
        heading="Who can swap"
        verb="Swap"
        options={possibleSwaps(rota, duty, house)}
        describe={({ person, back }) => `${nameOf(house, person)}, for ${shiftName(shiftOf(house, back!.shift))}`}
        onPick={({ outcome, person, back }) =>
          onPlay(outcome, `${name} and ${nameOf(house, person)} swap ${shiftName(shift)} and ${shiftName(shiftOf(house, back!.shift))}.`)
        }
      />
    </section>
  );
}

interface OptionsProps {
  heading: string;
  verb: string;
  options: Option[];
  describe: (option: Option) => string;
  onPick: (option: Option) => void;
}

/** The moves that keep the rules, and behind them the ones that don't, each with its reason. */
function Options({ heading, verb, options, describe, onPick }: OptionsProps) {
  const allowed = options.filter(isAllowed).sort((a, b) => b.outcome.solves.length - a.outcome.solves.length);
  const refused = options.filter((option) => !isAllowed(option));
  return (
    <section className="options">
      <h3>{heading}</h3>
      {allowed.length === 0 && <p>Nobody, without breaking a rule.</p>}
      <ul>
        {allowed.map((option) => (
          <li key={describe(option)}>
            <span>
              {describe(option)}
              {option.outcome.solves.length > 0 && <em>repairs {option.outcome.solves.length}</em>}
            </span>
            <button type="button" aria-label={`${verb}: ${describe(option)}`} onClick={() => onPick(option)}>
              {verb}
            </button>
          </li>
        ))}
      </ul>
      {refused.length > 0 && (
        <details>
          <summary>
            {refused.length} would break a rule
          </summary>
          <ul>
            {refused.map((option) => (
              <li key={describe(option)} className="refused">
                <b>{describe(option)}</b>
                {option.outcome.causes.map(({ says }) => (
                  <p key={says}>{says}</p>
                ))}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
