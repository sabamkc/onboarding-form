# onboarding-form

A four-step customer onboarding form. It runs entirely in the browser and sends nothing anywhere. Built with React, TypeScript and [`@sabamkc/ui`](https://github.com/sabamkc/ui).

**Live site:** https://sabamkc.github.io/onboarding-form/

## The flow

1. **About you:** name, email, optional phone, and date of birth. You must be 18 or older.
2. **Preferences:** how to contact you (required), interests, tools, preferred language (required), a monthly budget, and email notifications.
3. **Documents:** an ID document (PDF, JPEG or PNG, up to 5 MB). The file stays on your device and is not uploaded.
4. **Review:** check every answer, tick the terms, then submit. Submitting asks for confirmation first.

The success page says that nothing was sent. Your answers are kept in this browser tab until you submit or close the tab. A page refresh keeps the text answers, but you must upload the ID document again. See [ADR 0002](docs/adr/0002-session-draft-storage.md).

## Getting started

The project needs Node 24.23.0, which `.nvmrc` pins.

```sh
nvm use
npm ci
npm run dev
```

Open http://localhost:5173/onboarding-form/. The app lives under `/onboarding-form/`, the same path as on GitHub Pages.

The first time you run the browser tests, install the browsers:

```sh
npx playwright install chromium firefox webkit
```

## Scripts

| Script                  | What it does                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------ |
| `npm run dev`           | Starts the development server                                                        |
| `npm run build`         | Type-checks, builds to `dist/`, and writes `dist/404.html` for deep links            |
| `npm run preview`       | Serves the built site                                                                |
| `npm test`              | Runs the unit tests once                                                             |
| `npm run test:coverage` | Runs the unit tests with a coverage report                                           |
| `npm run e2e`           | Runs the browser tests in Chromium, Firefox and WebKit against the production build  |
| `npm run typecheck`     | Type-checks without building                                                         |
| `npm run lint`          | Runs ESLint with type-aware rules                                                    |
| `npm run format`        | Formats the files with Prettier                                                      |
| `npm run format:check`  | Checks the formatting without changing files                                         |
| `npm run check`         | Everything CI runs: formatting, lint, types, unit tests with coverage, and the build |

## Deployment

A push to `main` runs the `CI and deploy` workflow. It runs `verify` and the browser tests, then publishes `dist/` to GitHub Pages. Pull requests run the same checks, and `verify` must pass before a merge.

The app is published under `/onboarding-form/`, so `vite.config.ts` sets that base path. Deep links work because the build writes `404.html`; see [ADR 0001](docs/adr/0001-react-router-and-deep-links.md).

## Decisions

- [0001: React Router with BrowserRouter, and a 404 fallback for deep links](docs/adr/0001-react-router-and-deep-links.md)
- [0002: Keep progress in sessionStorage, and never store the ID file](docs/adr/0002-session-draft-storage.md)

## Changes

See [CHANGELOG.md](CHANGELOG.md).

## Licence

MIT. See [LICENSE](LICENSE).
