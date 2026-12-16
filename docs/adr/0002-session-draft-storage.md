# 0002: Keep progress in sessionStorage, and never store the ID file

- **Status:** Accepted
- **Date:** 2026-12-16

## Context

A user can fill in four steps, then refresh the page or move between steps. The form has no backend, so nothing is sent anywhere, and browser storage is the only place progress can survive a refresh. The ID document is a personal file, which the form must not keep.

## Decision

- The draft is saved as JSON under `onboarding.draft.v1` in **`sessionStorage`**, after each change (`src/storage/draftStorage.ts`). `sessionStorage` belongs to one browser tab and is cleared when the tab closes. `localStorage` was not used, because it would keep personal answers long after the form was closed.
- The ID file is held in memory only. It is never written to any storage. After a refresh, the Documents step asks for the file again.
- A stored draft is untrusted, because anyone can edit it in the developer tools. Every field is checked when it is loaded, and a draft that fails any check is replaced by the empty draft (`loadDraft` and `isOnboardingDraft` in `src/domain/draft.ts`).
- Storage errors never stop the form. If storage is blocked or full, the answers stay in memory for that page visit.
- A confirmed submission clears the draft and sets the flag `onboarding.submitted`. The success page shows only when that flag is set. Without it, the page redirects to About you with a replace, so Back does not return to it. "Start again" clears the flag.
- The About you step tells the user: "Your answers stay in this browser. They are kept until you submit or close this tab. Nothing is sent to us."

## Consequences

- After a refresh, the text answers, choices and terms are kept. The ID file is not, and the Documents step says so.
- Closing the tab deletes the answers, which matches the privacy notice.
- Each tab has its own draft. A new tab starts empty.
- Anyone who can open the developer tools for that tab can read the stored draft. The storage holds the user's own answers and no secrets.
- The draft key includes a version (`v1`), so a later format change can ignore old drafts.
- Sending the answers anywhere needs a new decision, with its own privacy review. It belongs in a separate project.
