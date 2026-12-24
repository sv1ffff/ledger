# Contributing to Ledger

Thanks for wanting to improve it.

## Workflow

1. Fork the repository.
2. Branch with a short name: `fix/tax-rounding`, `feat/currency-chooser`.
3. Keep the change focused, one idea per pull request.
4. Run it locally and check three things in a browser: the totals, the saved list, and the printed sheet at A4.
5. Open a pull request against `main`. `main` is protected: it takes pull requests, not direct pushes, and needs a passing build.

## What fits

- Money and rounding fixes, and new currencies.
- Print and layout fixes: anything that makes the A4 sheet better.
- Accessibility: keyboard order, labels, focus states.
- Arabic and English copy fixes, and RTL/bidi edge cases.

## What does not fit

- Trackers, analytics, or anything that sends a quote somewhere else.
- Turning the sheet into a paywalled or account-only feature.
- Changing the stack (Next.js, React, TypeScript, Cloudflare Pages, D1) or the design system.
- Renaming the project or moving the domain.

## Code

- TypeScript, strict. Tailwind classes plus the CSS variables in `app/globals.css`.
- Every new string goes into the dictionary in `src/i18n.ts`, and the layout has to hold in RTL.
- Money lives in cents everywhere. Never do arithmetic on formatted strings; the helpers in `src/types.ts` are the only place that formats.
- The sheet (`src/InvoiceSheet.tsx`) is used by both the editor and the public share page, so it takes no state and no hooks.
