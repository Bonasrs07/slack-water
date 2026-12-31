import { clock, dayName, shiftName, shiftsOf, type House, type Rota, type Shift } from './week';

export const MIN_REST = 11;
export const MAX_DAYS_IN_A_ROW = 5;

/** A rule that is broken: which one, for whom, when, by how much, and the sentence that says so. */
export interface Break {
  rule: 'rest' | 'row' | 'hours' | 'dayOff' | 'cover' | 'diver';
  person?: string;
  shifts: string[];
  /** Hours, days or people too many or too few. Lets two weeks be compared. */
  by: number;
  says: string;
}

type Rule = (rota: Rota, house: House) => Break[];

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Between the end of one shift and the start of the next there are at least 11 hours. */
const rest: Rule = (rota, house) =>
  house.people.flatMap((person) => {
    const mine = shiftsOf(person.id, rota, house);
    return mine.slice(1).flatMap((next, index) => {
      const last = mine[index]!;
      const hours = next.start - last.end;
      if (hours >= MIN_REST) return [];
      const between = hours === 0 ? 'with no rest at all' : `with ${count(hours, 'hour')} of rest`;
      return {
        rule: 'rest' as const,
        person: person.id,
        shifts: [last.id, next.id],
        by: MIN_REST - hours,
        says: `${person.name} finishes ${shiftName(last)} at ${clock(last.end)} and starts ${shiftName(next)} at ${clock(next.start)}, ${between}. The minimum is ${MIN_REST} hours.`,
      };
    });
  });

/** Nobody works more than 5 days in a row. */
const row: Rule = (rota, house) =>
  house.people.flatMap((person) => {
    const mine = shiftsOf(person.id, rota, house);
    let longest: Shift[] = [];
    let run: Shift[] = [];
    for (const shift of mine) {
      const gap = run.length === 0 ? 0 : shift.day - run.at(-1)!.day;
      run = gap <= 1 ? [...run, shift] : [shift];
      if (daysIn(run) > daysIn(longest)) longest = run;
    }
    const days = daysIn(longest);
    if (days <= MAX_DAYS_IN_A_ROW) return [];
    return {
      rule: 'row' as const,
      person: person.id,
      shifts: longest.map(({ id }) => id),
      by: days - MAX_DAYS_IN_A_ROW,
      says: `${person.name} works ${days} days in a row, ${dayName(longest[0]!.day)} to ${dayName(longest.at(-1)!.day)}. The most is ${MAX_DAYS_IN_A_ROW}.`,
    };
  });

const daysIn = (shifts: Shift[]) => new Set(shifts.map(({ day }) => day)).size;

/** Nobody works more hours than the contract says. */
const hours: Rule = (rota, house) =>
  house.people.flatMap((person) => {
    const mine = shiftsOf(person.id, rota, house);
    const total = mine.reduce((sum, { start, end }) => sum + end - start, 0);
    if (total <= person.hours) return [];
    return {
      rule: 'hours' as const,
      person: person.id,
      shifts: mine.map(({ id }) => id),
      by: total - person.hours,
      says: `${person.name} has ${total} hours this week. The contract says ${person.hours}.`,
    };
  });

/** An agreed day off stays off, also from a night that runs into it. */
const dayOff: Rule = (rota, house) =>
  house.people.flatMap((person) =>
    shiftsOf(person.id, rota, house).flatMap((shift) => {
      const day = person.daysOff.find((off) => shift.start < (off + 1) * 24 && shift.end > off * 24);
      if (day === undefined) return [];
      return {
        rule: 'dayOff' as const,
        person: person.id,
        shifts: [shift.id],
        by: 1,
        says: `${person.name} has ${dayName(day)} off, and ${shiftName(shift)} ${shift.day === day ? 'is on that day' : 'runs into it'}.`,
      };
    }),
  );

/** Every shift has enough people. */
const cover: Rule = (rota, house) =>
  house.shifts.flatMap((shift) => {
    const there = rota.filter((duty) => duty.shift === shift.id).length;
    if (there >= shift.needs) return [];
    return {
      rule: 'cover' as const,
      shifts: [shift.id],
      by: shift.needs - there,
      says: `${shiftName(shift)} has ${there === 0 ? 'nobody' : count(there, 'person', 'people')} and needs ${shift.needs}.`,
    };
  });

/** A shift with a feeding dive has a diver. A shift with nobody is already a matter of cover. */
const diver: Rule = (rota, house) =>
  house.shifts.flatMap((shift) => {
    const there = house.people.filter(({ id }) => rota.some((duty) => duty.shift === shift.id && duty.person === id));
    if (!shift.diver || there.length === 0 || there.some((person) => person.diver)) return [];
    return {
      rule: 'diver' as const,
      shifts: [shift.id],
      by: 1,
      says: `${shiftName(shift)} has a feeding dive and no diver. ${there.map(({ name }) => name).join(' and ')} can't do it.`,
    };
  });

/** A new rule is a new function in this list. Nothing else has to change. */
const RULES: Rule[] = [rest, row, hours, dayOff, diver, cover];

export const check = (rota: Rota, house: House): Break[] => RULES.flatMap((rule) => rule(rota, house));
