import { useState } from 'react';
import { FIRST_ROTA } from '../rules/house';
import type { Outcome } from '../rules/moves';
import type { Rota } from '../rules/week';

interface Step {
  rota: Rota;
  /** What the last move did, in words. Empty at the start. */
  note: string;
}

/** The week and how it got there. Undo works because no move ever changes an older rota. */
export function useRota() {
  const [steps, setSteps] = useState<Step[]>([{ rota: FIRST_ROTA, note: '' }]);
  const { rota, note } = steps.at(-1)!;
  return {
    rota,
    note,
    canUndo: steps.length > 1,
    play: (outcome: Outcome, what: string) => {
      const solved = outcome.solves.length;
      const result = solved === 0 ? '' : solved === 1 ? ' One rule is no longer broken.' : ` ${solved} rules are no longer broken.`;
      setSteps((all) => [...all, { rota: outcome.rota, note: what + result }]);
    },
    undo: () => setSteps((all) => (all.length > 1 ? all.slice(0, -1) : all)),
    restart: () => setSteps((all) => all.slice(0, 1)),
  };
}
