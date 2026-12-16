# Changelog

All notable changes to this project are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-16

### Added

- Four-step onboarding form: About you, Preferences, Documents and Review, then a success page. Built with `@sabamkc/ui` 0.1.1.
- Validation on each step, with an error summary that moves focus to the problem.
- Progress kept in `sessionStorage` for the current tab. The ID document is never stored.
- A confirmation dialog before submission. Nothing is sent anywhere.
- Deep links to each step, served through a `404.html` fallback on GitHub Pages.
- A Content Security Policy in `index.html`, which the production build keeps.
- 179 unit tests, with axe-core checks on every page, and browser tests in Chromium, Firefox and WebKit.
- Continuous integration: `verify` gates every pull request, and merges to `main` deploy to GitHub Pages.
- Architecture decision records 0001 and 0002 in `docs/adr`.

### Known limits

- The form sends nothing. A backend needs its own decision and privacy review.
- Screen readers and Windows high-contrast mode have not been checked by hand.
- Safari on macOS needs Option+Tab to reach buttons and radio buttons from the keyboard. The browser test for keyboard-only use is skipped in WebKit for that reason.
