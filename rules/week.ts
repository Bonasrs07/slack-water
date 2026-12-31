// Time is counted in hours from Monday at 00:00, so Tuesday at 22:00 is 46.

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
const DAYS_IN_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export interface Shift {
  id: string; // 'tue-night'
  day: number; // 0 is Monday. A night belongs to the day it starts on.
  kind: string;
  start: number;
  end: number;
  /** How many people it takes. */
  needs: number;
  /** One of them has to be a diver. */
  diver: boolean;
}

/** One person on one shift. */
export interface Duty {
  person: string;
  shift: string;
}

/** The whole week. Never changed in place: every move makes a new one. */
export type Rota = readonly Duty[];

export interface Person {
  id: string;
  name: string;
  diver: boolean;
  /** Hours a week in the contract. */
  hours: number;
  /** Days off that were agreed, 0 is Monday. */
  daysOff: number[];
}

export interface House {
  people: Person[];
  shifts: Shift[];
}

/** 'Tuesday evening' */
export const shiftName = (shift: Shift): string => `${DAYS_IN_FULL[shift.day]} ${shift.kind}`;
export const dayName = (day: number): string => DAYS_IN_FULL[day]!;

/** '22:00' */
export const clock = (hour: number): string => `${String(hour % 24).padStart(2, '0')}:00`;

/** What someone works, in order of time. */
export function shiftsOf(person: string, rota: Rota, house: House): Shift[] {
  const mine = new Set(rota.filter((duty) => duty.person === person).map((duty) => duty.shift));
  return house.shifts.filter(({ id }) => mine.has(id)); // house.shifts is already in order
}
