# Slack Water (demo)

A staff rota for an invented aquarium, where every broken rule says who, when and by how much, and every possible swap is checked before anyone agrees to it. The place, the people and the week are made up.

![The week as a chart: one row for each person, with the broken rules in coral and the list of repairs on the right](docs/screenshot.png)

**Try it:** https://slack-water-cex.pages.dev

The week starts with four broken rules. Press "Repair" on one of them. You see who can take the shift, who can swap, and for everyone else the exact reason why not. Four moves are enough to fix it all.

Slack water is the still moment between two tides. Here it is the rest between two shifts, which the chart draws to scale.

## Run it

You need Node 22 or newer. There is no key, no account and no database to set up.

```bash
npm install && npm run dev
```

## How it fits together

```text
 rota + house ──► rules/rules.ts ──► broken rules, each with its sentence
                       ▲                         │
                       │                         ▼
                 rules/moves.ts ◄── a move ── src/ (React)
                 "what would this change?"
```

| File | What it holds |
|---|---|
| `rules/week.ts` | Shifts, people and time, counted in hours from Monday |
| `rules/rules.ts` | Six rules, one function each |
| `rules/moves.ts` | Tries a move and tells what it breaks and what it repairs |
| `rules/house.ts` | The invented aquarium and its week |
| `src/` | The page. It draws what the rules answer and decides nothing itself |

The rules: 11 hours of rest between shifts, at most 5 days in a row, no more hours than the contract, agreed days off, enough people on each shift, and a diver on every shift with a feeding dive.

**Stack:** TypeScript, React 19, Vite, Vitest, Playwright, Cloudflare Pages.

This demo runs on Cloudflare. For production apps I use Supabase and Vercel.

## Three decisions

**1. A rule answers with a reason, not with yes or no.** Each rule is a function that gets the week and returns what is broken: which rule, for whom, on which shifts, by how much, and one sentence. The chart, the list of problems and the refused swaps all show that same answer, so they can't disagree. A new rule is one more function in a list. The price is that the sentences live next to the logic, so a second language would mean separating them.

**2. A move is judged by what it changes.** The simple way is to allow a swap only if the week is perfect afterwards. A week that already has problems could then never be repaired one step at a time. So the app checks the week before and after, and refuses a move only for rules it breaks or makes worse. "Worse" needs the number: someone who is 8 hours over and gets another shift breaks no new rule, but should still be refused. The price is that every option checks the whole week again, which is fine for one team and would need care for hundreds of people.

**3. Time is a number of hours, not a date.** Tuesday at 22:00 is 46. A night that ends on the next day needs no special case, and rest is a subtraction. The price is that the two weeks when the clocks change are not handled: that night is an hour longer or shorter than the app believes.

## Tests

```bash
npm test                 # the rules and the moves
npx playwright install chromium
npm run test:browser     # the built site, on a desktop and a phone screen
```

- 300 random weeks are checked a second way, by walking through the week hour by hour, and both ways have to agree about rest and hours.
- A test repairs the demo week with four allowed moves and ends with no broken rule.
- The browser tests repair the same week by clicking, and also cover the keyboard and an accessibility scan with axe. They run in Chromium only.

## Left out on purpose

- **An automatic schedule.** The app shows who can take a shift. A person decides.
- **The weeks before and after.** Rest and days in a row are counted inside this one week.
- **Saving.** Reloading the page brings the first week back.
- **Real labour law.** The numbers are examples, not legal advice.

## Credit

Built by me with AI coding agents.

The typeface is [Familjen Grotesk](https://github.com/familjen/Familjen-Grotesk), under the SIL Open Font License.
