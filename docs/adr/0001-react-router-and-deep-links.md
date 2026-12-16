# 0001: React Router with BrowserRouter, and a 404 fallback for deep links

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

The form has four steps and a success page, and each has its own address: `/about`, `/preferences`, `/documents`, `/review` and `/success`. A user can open a step directly, refresh it, or use the browser's Back button. The site is static and runs on GitHub Pages, which has no server to answer for those addresses.

## Decision

- Routing uses **React Router** (`react-router` 8.5.3) with **`BrowserRouter`**, as the project owner asked. Steps have normal paths, not hash fragments.
- The router's basename comes from Vite's `base`, which is `/onboarding-form/` for the deployed site. `routerBasename` in `src/routing/routes.ts` strips the trailing slash.
- Any unknown path redirects to `/about` (`src/App.tsx`).
- The build copies `dist/index.html` to `dist/404.html` (the `build` script in `package.json`). GitHub Pages serves that file for any address without a file, so a deep link such as `/onboarding-form/preferences` still loads the app.
- The copy has no inline script, so the Content Security Policy is the same on both pages.

## Consequences

- A deep link returns HTTP status **404**, although the page renders. This is how GitHub Pages behaves. It was checked on the live site: the root returns 200, and `/onboarding-form/preferences` returns 404 with the Preferences step on screen. Search engines and link checkers will report those addresses as missing. That is acceptable, because the form is not meant to be indexed.
- Hash routing (`HashRouter`) would avoid the 404 status, but it puts `#` in every address. It was not chosen.
- Any host that can serve `404.html` as a fallback can run the app unchanged. No server code is needed.
- If the site moves to another path, `base` in `vite.config.ts` must change with it. The end-to-end tests use the same path.
