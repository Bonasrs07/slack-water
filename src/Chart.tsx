import type { CSSProperties } from 'react';
import { MIN_REST, type Break } from '../rules/rules';
import { DAYS, shiftName, shiftsOf, type House, type Rota, type Shift } from '../rules/week';
import type { Selection } from './App';
import { Flag } from './Flag';

/** The week and the end of its last night, in hours. */
const LENGTH = 7 * 24 + 6;

const place = (start: number, end: number): CSSProperties => ({
  left: `${(start / LENGTH) * 100}%`,
  width: `${((end - start) / LENGTH) * 100}%`,
});

interface ChartProps {
  house: House;
  rota: Rota;
  problems: Break[];
  selection: Selection;
  onSelect: (selection: Selection) => void;
}

/** A row for each person, drawn to scale. The rest between two shifts is as visible as the shifts. */
export function Chart({ house, rota, problems, selection, onSelect }: ChartProps) {
  const broken = (shift: Shift, person?: string) =>
    problems.some((item) => item.person === person && item.shifts.includes(shift.id));
  const total = (person: string) => shiftsOf(person, rota, house).reduce((sum, { start, end }) => sum + end - start, 0);

  return (
    <div className="chart" role="region" aria-label="The week" tabIndex={0}>
      <div className="sheet">
        <div className="line days" aria-hidden="true">
          <div className="who" />
          <div className="track">
            {DAYS.map((day, index) => (
              <span key={day} style={place(index * 24, index * 24 + 24)}>
                {day}
              </span>
            ))}
          </div>
        </div>

        <ul>
          {house.people.map((person) => {
            const mine = shiftsOf(person.id, rota, house);
            const hours = total(person.id);
            return (
              <li key={person.id} className="line">
                <div className="who">
                  <b>{person.name}</b> {person.diver && <Flag label="diver" />}
                  <span className={hours > person.hours ? 'over' : undefined}>
                    {hours} of {person.hours} h
                  </span>
                </div>
                <div className="track">
                  {mine.slice(1).map((next, index) => {
                    const rest = next.start - mine[index]!.end;
                    const short = rest < MIN_REST;
                    return (
                      <span key={next.id} className={short ? 'rest short' : 'rest'} style={place(mine[index]!.end, next.start)} aria-hidden="true">
                        {short && <b>{rest} h</b>}
                      </span>
                    );
                  })}
                  {person.daysOff.map((day) => (
                    <span key={day} className="off" style={place(day * 24, day * 24 + 24)}>
                      off
                    </span>
                  ))}
                  {mine.map((shift) => (
                    <button
                      key={shift.id}
                      type="button"
                      className={broken(shift, person.id) ? 'bar broken' : 'bar'}
                      style={place(shift.start, shift.end)}
                      aria-pressed={selection?.shift === shift.id && selection.person === person.id}
                      aria-label={`${person.name}, ${shiftName(shift)}, from ${shift.start % 24} to ${shift.end % 24}`}
                      onClick={() => onSelect({ shift: shift.id, person: person.id })}
                    >
                      {shift.start % 24}
                    </button>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>

        <div className="line cover">
          <div className="who">
            <b>On each shift</b>
            <span>there, of needed</span>
          </div>
          <div className="track">
            {house.shifts.map((shift) => {
              const there = rota.filter((duty) => duty.shift === shift.id).length;
              const bad = broken(shift);
              const noDiver = problems.some((item) => item.rule === 'diver' && item.shifts.includes(shift.id));
              return (
                <button
                  key={shift.id}
                  type="button"
                  className={bad ? 'cell broken' : 'cell'}
                  style={place(shift.start, shift.end)}
                  aria-pressed={selection?.shift === shift.id && selection.person === undefined}
                  aria-label={`${shiftName(shift)}, ${there}/${shift.needs} people${bad ? ', a rule is broken' : ''}`}
                  onClick={() => onSelect({ shift: shift.id })}
                >
                  {noDiver ? <Flag label="no diver" /> : `${there}/${shift.needs}`}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
