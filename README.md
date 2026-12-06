# Placecard

Event dietary and catering management: guests reply once and say what they can't eat, the planner
seats and locks the final count, the caterer cooks exact numbers, and the floor captain serves each
plate to its seat. See [DRAFT.md](DRAFT.md) for the problem, terms, roles and journeys.

The repository is still called `pass`, and the demo is published at `/pass/`.

- `bun install`, then `bun run mock:dev`. Sign in with **Continue**, then any 6-digit code.
- Demo people (password `demo1234`): planner `nadia@placecard.test`, guest `kenji@placecard.test`,
  caterer `marco@placecard.test`, floor captain `lina@placecard.test`.
- Tours: four read-only tours, one per role, and "One nut allergy", which plays the whole story and
  changes the demo data.
- `bun run check` lints and type-checks; `bun run test:checks` and `bun run test:features` test.
  The rules live in `test-sm/placecard/dinner.json`.
