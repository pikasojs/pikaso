# Contributing to Pikaso

Bug reports, ideas and pull requests are welcome.

## Report a bug

[Open an issue](https://github.com/pikasojs/pikaso/issues) with the version of Pikaso, the steps to reproduce it and, if possible, a small online example.

## Setup

```sh
git clone https://github.com/pikasojs/pikaso.git
cd pikaso
npm install
```

## Commands

| Command | |
| - | - |
| `npm run typecheck` | Checks the types |
| `npm run lint` | Checks the code style. `npm run lint -- --fix` fixes most of the problems |
| `npm run test:unit` | Runs the unit and integration tests with Jest |
| `npm run test:e2e` | Runs the browser tests with Cypress |
| `npm run build` | Creates the `esm`, `lib` and `umd` bundles |

## Code

- Every module has its own folder and is exported from its `index.ts`.
- Public types live in `src/types`.
- Public and protected members have a JSDoc comment.
- An action that changes shapes goes through `board.history.create(nodes, action)`, so it can be undone. It needs to get all of the nodes that the action changes.
- Positions of the pointer come from `board.getPointerPosition()`, so they are correct when the board is zoomed.

## Tests

- Unit tests are next to the source as `index.test.ts`.
- Tests of a whole feature are in `tests/integration`.
- Tests that need a real browser, such as pointer actions and pixels, are in `cypress/e2e`.

A bug fix needs a test that fails without the fix.

## Pull requests

- Create the branch from `master`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), such as `fix(history): keep the order of shapes after undo`.
- Mention every breaking change in the description.
