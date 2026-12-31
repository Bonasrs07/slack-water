import { check, type Break } from './rules';
import type { Duty, House, Rota } from './week';

/** Everything a planner can do is taking some duties away and adding others. */
export interface Move {
  remove: Duty[];
  add: Duty[];
}

export interface Outcome {
  rota: Rota;
  /** Rules that this move breaks, or breaks worse than before. */
  causes: Break[];
  /** Rules that were broken and no longer are. */
  solves: Break[];
}

const same = (a: Duty, b: Duty) => a.person === b.person && a.shift === b.shift;
const works = (rota: Rota, duty: Duty) => rota.some((other) => same(other, duty));

export const give = (shift: string, person: string): Move => ({ remove: [], add: [{ person, shift }] });
export const takeOff = (duty: Duty): Move => ({ remove: [duty], add: [] });
export const handOver = (duty: Duty, person: string): Move => ({ remove: [duty], add: [{ ...duty, person }] });
export const swap = (a: Duty, b: Duty): Move => ({
  remove: [a, b],
  add: [
    { person: a.person, shift: b.shift },
    { person: b.person, shift: a.shift },
  ],
});

/** The same rule, for the same person, about the same shifts. */
const about = ({ rule, person, shifts }: Break) =>
  rule === 'hours' || rule === 'row' ? `${rule} ${person}` : `${rule} ${person} ${shifts.join()}`;

/**
 * Judges a move by what it changes, not by whether the week is perfect afterwards. A week with
 * problems can then still be repaired one move at a time.
 */
export function tryMove(rota: Rota, move: Move, house: House): Outcome {
  const next = [...rota.filter((duty) => !move.remove.some((gone) => same(gone, duty))), ...move.add];
  const before = new Map(check(rota, house).map((item) => [about(item), item]));
  const after = check(next, house);
  const left = new Set(after.map(about));
  return {
    rota: next,
    causes: after.filter((item) => item.by > (before.get(about(item))?.by ?? 0)),
    solves: [...before.values()].filter((item) => !left.has(about(item))),
  };
}

export interface Option {
  person: string;
  /** What the other person gives back. Only in a swap. */
  back?: Duty;
  move: Move;
  outcome: Outcome;
}

const option = (rota: Rota, house: House, person: string, move: Move, back?: Duty): Option => ({
  person,
  ...(back && { back }),
  move,
  outcome: tryMove(rota, move, house),
});

/** Everyone who could be put on a shift, each with what it would break. */
export const whoCanTake = (rota: Rota, shift: string, house: House): Option[] =>
  house.people
    .filter(({ id }) => !works(rota, { person: id, shift }))
    .map(({ id }) => option(rota, house, id, give(shift, id)));

/** Everyone who could take over someone's duty and give nothing back. */
export const whoCanReplace = (rota: Rota, duty: Duty, house: House): Option[] =>
  house.people
    .filter(({ id }) => !works(rota, { ...duty, person: id }))
    .map(({ id }) => option(rota, house, id, handOver(duty, id)));

/** Every duty of someone else that could be traded for this one. */
export const possibleSwaps = (rota: Rota, duty: Duty, house: House): Option[] =>
  rota
    .filter((other) => other.person !== duty.person && other.shift !== duty.shift)
    .filter((other) => !works(rota, { ...duty, person: other.person }) && !works(rota, { ...other, person: duty.person }))
    .map((other) => option(rota, house, other.person, swap(duty, other), other));

export const isAllowed = ({ outcome }: Option): boolean => outcome.causes.length === 0;
