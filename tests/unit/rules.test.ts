import { describe, expect, it } from 'vitest';
import { AQUARIUM, FIRST_ROTA } from '../../rules/house';
import { check } from '../../rules/rules';
import type { House, Rota } from '../../rules/week';

/** Two people and no demands from the shifts, so that only the rule under test can break. */
const quiet: House = {
  shifts: AQUARIUM.shifts.map((shift) => ({ ...shift, needs: 0, diver: false })),
  people: [
    { id: 'ada', name: 'Ada', diver: true, hours: 80, daysOff: [] },
    { id: 'ben', name: 'Ben', diver: false, hours: 80, daysOff: [2] },
  ],
};
const rota = (person: string, shifts: string): Rota => shifts.split(' ').map((shift) => ({ person, shift }));
const says = (week: Rota, house = quiet) => check(week, house).map((item) => item.says);

describe('rest', () => {
  it('names both shifts, the hours of rest and the minimum', () => {
    expect(says(rota('ada', 'tue-evening wed-morning'))).toEqual([
      'Ada finishes Tuesday evening at 22:00 and starts Wednesday morning at 06:00, with 8 hours of rest. The minimum is 11 hours.',
    ]);
  });
  it('says it plainly when there is none', () => {
    expect(says(rota('ada', 'tue-morning tue-evening'))[0]).toContain('with no rest at all');
  });
  it('accepts 16 hours, over midnight too', () => {
    expect(says(rota('ada', 'tue-night wed-night'))).toEqual([]);
  });
  it('does not depend on the order of the rota', () => {
    expect(says(rota('ada', 'wed-morning tue-evening'))).toEqual(says(rota('ada', 'tue-evening wed-morning')));
  });
});

describe('days in a row', () => {
  it('accepts five and refuses six', () => {
    expect(says(rota('ada', 'mon-morning tue-morning wed-morning thu-morning fri-morning'))).toEqual([]);
    expect(says(rota('ada', 'mon-morning tue-morning wed-morning thu-morning fri-morning sat-morning'))).toEqual([
      'Ada works 6 days in a row, Monday to Saturday. The most is 5.',
    ]);
  });
  it('starts counting again after a free day', () => {
    expect(says(rota('ada', 'mon-morning tue-morning wed-morning fri-morning sat-morning sun-morning'))).toEqual([]);
  });
});

it('hours: adds up the week and compares it with the contract', () => {
  const house = { ...quiet, people: [{ ...quiet.people[0]!, hours: 20 }] };
  expect(says(rota('ada', 'mon-morning wed-morning'), house)).toEqual([]);
  expect(says(rota('ada', 'mon-morning wed-morning fri-morning'), house)).toEqual(['Ada has 24 hours this week. The contract says 20.']);
});

it('day off: covers the day itself and the night that runs into it', () => {
  expect(says(rota('ben', 'wed-morning'))).toEqual(['Ben has Wednesday off, and Wednesday morning is on that day.']);
  expect(says(rota('ben', 'tue-night'))).toEqual(['Ben has Wednesday off, and Tuesday night runs into it.']);
  expect(says(rota('ben', 'tue-evening thu-morning'))).toEqual([]);
});

describe('cover and divers', () => {
  const only = (needs: number, diver: boolean): House => ({
    ...quiet,
    shifts: [{ ...quiet.shifts[0]!, needs, diver }],
  });
  it('counts who is missing', () => {
    expect(says([], only(1, false))).toEqual(['Monday morning has nobody and needs 1.']);
    expect(says(rota('ben', 'mon-morning'), only(2, false))).toEqual(['Monday morning has 1 person and needs 2.']);
  });
  it('asks for a diver only once someone is there', () => {
    expect(says(rota('ben', 'mon-morning'), only(1, true))).toEqual(["Monday morning has a feeding dive and no diver. Ben can't do it."]);
    expect(says(rota('ada', 'mon-morning'), only(1, true))).toEqual([]);
    expect(says([], only(1, true))).toHaveLength(1);
  });
});

it('the demo week starts with four different problems', () => {
  expect(check(FIRST_ROTA, AQUARIUM).map(({ rule }) => rule)).toEqual(['rest', 'hours', 'diver', 'cover']);
});
