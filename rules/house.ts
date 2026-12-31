import { DAYS, type House, type Rota, type Shift } from './week';

/** A day has three shifts that follow each other, so the night ends when the morning starts. */
const KINDS = [
  { kind: 'morning', start: 6, needs: 2, diver: true },
  { kind: 'evening', start: 14, needs: 2, diver: false },
  { kind: 'night', start: 22, needs: 1, diver: false },
];

const shifts: Shift[] = DAYS.flatMap((name, day) =>
  KINDS.map(({ kind, start, needs, diver }) => ({
    id: `${name.toLowerCase()}-${kind}`,
    day,
    kind,
    start: day * 24 + start,
    end: day * 24 + start + 8,
    needs,
    diver,
  })),
);

/** The Saltmarsh Aquarium does not exist, and neither do these people. */
export const AQUARIUM: House = {
  shifts,
  people: [
    { id: 'nia', name: 'Nia Brook', diver: true, hours: 40, daysOff: [] },
    { id: 'omar', name: 'Omar Castell', diver: true, hours: 40, daysOff: [3] },
    { id: 'petra', name: 'Petra Holm', diver: false, hours: 40, daysOff: [] },
    { id: 'quentin', name: 'Quentin Shaw', diver: false, hours: 40, daysOff: [] },
    { id: 'rosa', name: 'Rosa Albin', diver: true, hours: 32, daysOff: [] },
    { id: 'sami', name: 'Sami Okoro', diver: false, hours: 40, daysOff: [5, 6] },
    { id: 'tilda', name: 'Tilda Wren', diver: false, hours: 40, daysOff: [] },
    { id: 'ugo', name: 'Ugo Ferran', diver: true, hours: 24, daysOff: [0] },
  ],
};

const WEEK: Record<string, string> = {
  nia: 'thu-night sun-evening',
  omar: 'tue-morning wed-morning fri-evening sat-night sun-night',
  petra: 'mon-evening tue-evening wed-evening thu-evening sat-morning sun-morning',
  quentin: 'mon-evening tue-night thu-evening sat-evening sun-evening',
  rosa: 'mon-night wed-night sat-morning sun-morning',
  sami: 'mon-morning tue-evening wed-evening thu-morning fri-evening',
  tilda: 'mon-morning tue-morning fri-morning sat-evening',
  ugo: 'wed-morning thu-morning fri-morning',
};

/** A week with four broken rules, each of a different kind. All four can be repaired. */
export const FIRST_ROTA: Rota = Object.entries(WEEK).flatMap(([person, ids]) =>
  ids.split(' ').map((shift) => ({ person, shift })),
);
