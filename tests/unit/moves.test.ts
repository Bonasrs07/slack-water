import { describe, expect, it } from 'vitest';
import { AQUARIUM as house, FIRST_ROTA } from '../../rules/house';
import { give, isAllowed, possibleSwaps, swap, takeOff, tryMove, whoCanReplace, whoCanTake } from '../../rules/moves';
import { check, MIN_REST } from '../../rules/rules';
import type { Rota } from '../../rules/week';

const duty = (person: string, shift: string) => ({ person, shift });
const sorted = (rota: Rota) => rota.map(({ person, shift }) => `${shift} ${person}`).sort();

describe('judging a move', () => {
  it('reports only what the move changes, not the problems that were there', () => {
    const { causes, solves } = tryMove(FIRST_ROTA, give('fri-night', 'nia'), house);
    expect(causes).toEqual([]);
    expect(solves.map(({ rule }) => rule)).toEqual(['cover']);
  });

  it('counts making a broken rule worse as breaking it', () => {
    const { causes } = tryMove(FIRST_ROTA, give('fri-night', 'petra'), house); // Petra is over the contract already
    expect(causes.map(({ rule, by }) => [rule, by])).toContainEqual(['hours', 16]);
  });

  it('never changes the rota it was given', () => {
    const before = structuredClone(FIRST_ROTA);
    tryMove(FIRST_ROTA, takeOff(duty('nia', 'thu-night')), house);
    expect(FIRST_ROTA).toEqual(before);
  });

  it('trades both sides of a swap, and swapping back gives the same week', () => {
    const [a, b] = [duty('sami', 'thu-morning'), duty('quentin', 'thu-evening')];
    const there = tryMove(FIRST_ROTA, swap(a, b), house).rota;
    expect(there).toContainEqual(duty('sami', 'thu-evening'));
    expect(there).toContainEqual(duty('quentin', 'thu-morning'));
    const back = tryMove(there, swap(duty('sami', 'thu-evening'), duty('quentin', 'thu-morning')), house).rota;
    expect(sorted(back)).toEqual(sorted(FIRST_ROTA));
  });
});

describe('the options', () => {
  it('leaves nobody out: each person is allowed or gets a reason', () => {
    const options = whoCanTake(FIRST_ROTA, 'fri-night', house);
    expect(options).toHaveLength(house.people.length);
    expect(options.filter(isAllowed).map(({ person }) => person)).toEqual(['nia']);
    options.filter((option) => !isAllowed(option)).forEach(({ outcome }) => expect(outcome.causes[0]!.says).not.toBe(''));
  });

  it('does not offer someone a shift they are already on', () => {
    expect(whoCanTake(FIRST_ROTA, 'mon-morning', house).map(({ person }) => person)).not.toContain('sami');
    for (const { person, back } of possibleSwaps(FIRST_ROTA, duty('sami', 'mon-morning'), house)) {
      expect(person).not.toBe('tilda'); // also on Monday morning
      expect(back!.shift).not.toBe('tue-evening'); // Sami works it already
    }
  });
});

it('the demo week can be repaired completely with four allowed moves', () => {
  let rota: Rota = FIRST_ROTA;
  const play = (options: ReturnType<typeof whoCanTake>, person: string, back?: string) => {
    const option = options.find((it) => it.person === person && it.back?.shift === back)!;
    expect(isAllowed(option)).toBe(true);
    rota = option.outcome.rota;
  };
  play(whoCanTake(rota, 'fri-night', house), 'nia');
  play(whoCanReplace(rota, duty('petra', 'wed-evening'), house), 'nia');
  play(possibleSwaps(rota, duty('sami', 'thu-morning'), house), 'quentin', 'thu-evening');
  play(possibleSwaps(rota, duty('tilda', 'mon-morning'), house), 'omar', 'sun-night');
  expect(check(rota, house)).toEqual([]);
});

describe('300 random weeks', () => {
  let seed = 20270104;
  const random = (below: number) => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
    return seed % below;
  };
  const weeks = Array.from({ length: 300 }, (): Rota => {
    const all = new Map<string, { person: string; shift: string }>();
    for (let index = 0; index < 35; index++) {
      const next = duty(house.people[random(house.people.length)]!.id, house.shifts[random(house.shifts.length)]!.id);
      all.set(next.person + next.shift, next);
    }
    return [...all.values()];
  });

  it('agree with a clock that walks through the week hour by hour', () => {
    for (const rota of weeks) {
      for (const person of house.people) {
        const starts = new Set<number>();
        const working = new Set<number>();
        for (const { start, end, id } of house.shifts) {
          if (!rota.some((it) => it.person === person.id && it.shift === id)) continue;
          starts.add(start);
          for (let hour = start; hour < end; hour++) working.add(hour);
        }
        // Every start that comes less than 11 hours after an hour of work is a broken rest.
        const short = [...starts].filter((start) => Array.from({ length: MIN_REST }, (_, back) => start - 1 - back).some((hour) => working.has(hour)));
        const mine = check(rota, house).filter((item) => item.person === person.id);
        expect(mine.filter(({ rule }) => rule === 'rest')).toHaveLength(short.length);
        expect(mine.some(({ rule }) => rule === 'hours')).toBe(working.size > person.hours);
      }
    }
  });

  it('never get a new problem from a move that was called allowed', () => {
    for (const rota of weeks.slice(0, 40)) {
      const before = new Set(check(rota, house).map(({ says }) => says));
      const pick = rota[random(rota.length)]!;
      const options = [...whoCanReplace(rota, pick, house), ...possibleSwaps(rota, pick, house)].filter(isAllowed);
      for (const { outcome } of options) {
        expect(outcome.rota).toHaveLength(rota.length);
        const total = check(outcome.rota, house).length;
        expect(total).toBeLessThanOrEqual(before.size);
      }
    }
  });
});
