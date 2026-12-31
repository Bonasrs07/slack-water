import type { Break } from '../rules/rules';

export function Problems({ problems, onOpen }: { problems: Break[]; onOpen: (problem: Break) => void }) {
  if (problems.length === 0) {
    return (
      <section>
        <h2 tabIndex={-1}>No rule is broken</h2>
        <p>The week is ready. Pick any shift in the chart to see who else could take it, and why others can’t.</p>
      </section>
    );
  }
  return (
    <section>
      <h2 tabIndex={-1}>{problems.length === 1 ? '1 rule is broken' : `${problems.length} rules are broken`}</h2>
      <ul className="problems">
        {problems.map((problem) => (
          <li key={problem.says}>
            <p>{problem.says}</p>
            <button type="button" onClick={() => onOpen(problem)}>
              Repair
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
