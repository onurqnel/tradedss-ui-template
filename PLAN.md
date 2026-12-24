# Plan: sieve-template

A web-only starting point for sieve's application, extracted from `~/git/tradedss/web` (read
through `git ls-files` only; tradedss stays unchanged). Terms: [GLOSSARY.md](GLOSSARY.md). The
owner settled every decision below in the grilling rounds of 2026-12-17 (Q1–Q35).

## Decisions

- **Where**: `~/git/sieve-template`, local `git init`, no remote; a template an app is copied from,
  kept general (Q8). Web only: no Python, no HTTP API of its own (Q2). sieve is not touched (Q14).
- **In**: the app shell and menu, hash routing, the mock pages (Home: hero, features, pricing,
  contact; About with its scripted chat; Terms), the sign-in (Login page, sign-in guard,
  skeletons, Log out) and a Dashboard placeholder as the one protected page; the look as it is:
  Geist Mono, dark first, glass, aurora, the Studio menu (Q4, Q10, Q11).
- **Out**: the evening views and their report schemas, labels and rules panel; evilcharts and
  echarts; badge and select; Vercel files and analytics; the TradeDSS brand; anything of the
  evening contract (Q4, Q5, Q9).
- **Third-party code** enters as the template's own code, freely edited; its source and licence
  headers are removed (Q9b, the owner's call and responsibility).
- **Copy**: English, `lang="en"`, neutral placeholder text with no digit, brand `sieve`; Contact
  sends nothing; the chat stays scripted (Q6, Q10).
- **Packages**: each pinned exactly (`-E`) at its newest version published at least 7 days ago
  (cutoff 2026-12-10), `@types/node` at the newest 24.x to match Node 24 (Q7, Q12, Q34). A major
  bump that breaks the build is reported to the owner, not rolled back on my own.
- **Names**: Sign-in, Sign-in guard, Grid line (Q28–Q30). The `/api/session` route and the
  `session` cookie keep their names as contract.

### Packages

| Dependency                      | Version | Dev dependency                 | Version                |
| ------------------------------- | ------- | ------------------------------ | ---------------------- |
| react, react-dom                | 19.3.1  | vite                           | 8.4.2                  |
| motion                          | 15.0.2  | @vitejs/plugin-react           | 6.3.1                  |
| lucide-react                    | 1.89.0  | tailwindcss, @tailwindcss/vite | 4.3.5                  |
| zod                             | 4.6.7   | typescript                     | 7.0.2                  |
| clsx                            | 2.1.1   | @types/react                   | 19.3.3                 |
| tailwind-merge                  | 3.7.3   | @types/react-dom               | 19.3.0                 |
| class-variance-authority        | 0.7.1   | @types/node                    | 24.19.4                |
| @radix-ui/react-slot            | 1.5.3   | oxlint                         | 1.97.0                 |
| @fontsource-variable/geist-mono | 5.3.1   | prettier                       | 3.10.2                 |
|                                 |         | @playwright/test               | 1.65.2 (chromium-1255) |

## Layout

```
README.md  CLAUDE.md  GLOSSARY.md  .gitignore
package.json  package-lock.json  index.html  vite.config.ts  tsconfig.json
playwright.config.ts  .oxlintrc.json  .prettierignore  components.json
src/
  main.tsx  App.tsx  styles.css  lib/utils.ts
  routes.tsx       route table (candidate 2)
  signin.tsx       sign-in guard, sign-in requests, skeletons, Log out (candidates 1 and 8)
  load.tsx         useLoad, Failed with Try again, Notice (candidate 7)
  form.tsx         useCheckedForm, its field check, Problem (candidate 6)
  decoration.tsx   column, guide lines, grid lines, squares, inset, tagline, Words, Flickering (candidate 3)
  menu.tsx
  pages/           home sections (hero, features, pricing, contact), about, chat, terms, login, dashboard
  components/ui/   button, card, aurora-background, encrypted-text
tests/
  screen.ts        the safe-screen check (candidate 5)
  api.ts           the stateful /api fake (candidate 4)
  theme.spec.ts  font.spec.ts  menu.spec.ts  landing.spec.ts  contact.spec.ts  signin.spec.ts
```

A page imports `decoration.tsx`, `form.tsx`, `load.tsx`, `signin.tsx` and `components/`, never
another page, so a mock page deletes cleanly (About keeps its chat). No lint rule enforces it.

## Modules

- **Route table** (`routes.tsx`): each page once: address, name, public or protected, place in
  the menu and the footer. `#/` Home, `#/about`, `#/terms`, `#/login` (`?signup` for Sign up),
  `#/dashboard` (protected, "Dashboard"); any other address is Home. Parsing, the menu, the
  footer and the render all read it (Q22).
- **Sign-in guard** (`signin.tsx`), in a production build (Q19–Q21):
  - opening a protected page asks `GET /api/session`; while unanswered, the Dashboard skeleton if
    the browser's non-secret `localStorage` hint says its last answer found a sign-in, else the
    Login skeleton; 204 shows the page; 401 puts the Login page at the address, which a sign-in
    then opens; any other answer or a network failure shows the failed request with Try again;
  - a later protected view asks again behind the shown page, so a sign-in that has gone meets
    the Login page there; any `/api` 401 through the module ends the sign-in;
  - `#/login` asks `GET /api/session` once and sends a signed-in browser to `#/dashboard`; Log
    out (`POST /api/logout`) sits above protected pages and leads to `#/login`; a public page
    asks the API nothing;
  - in a development build there is no sign-in: protected pages open, the Login page sends
    nothing and says so.
- **Load state** (`load.tsx`): `useLoad` (loading, failed, done; retry and refresh), Failed with
  Try again, Notice; English copy. No spinner: the guard's skeleton is the loading state; the
  Dashboard placeholder loads nothing and no new `/api` route is invented (Q27).
- **Checked form** (`form.tsx`): the hook, its field check and the Problem line, used by Login
  and Contact; each page keeps its own field rows (Q26).
- **Decoration kit** (`decoration.tsx`): the shared layout and decoration the pages import
  (Q23).

### The /api contract

The client calls these relative routes and validates a refusal's JSON with Zod. The future API
must answer them so (as tradedss's production API does):

| Route                                  | Answer                                                                                                                            |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/login` `{email, password}`  | 204 and the `session` cookie (`HttpOnly`, `Secure`, `SameSite=Strict`, path `/api`); a refusal `{detail: <code>}` with its status |
| `POST /api/signup` `{email, password}` | 204, no sign-in; a refusal `{detail: <code>}`                                                                                     |
| `POST /api/logout`                     | 204, the cookie cleared whatever happens                                                                                          |
| `GET /api/session`                     | 204 signed in; 401 `{detail}` without a sign-in                                                                                   |

Refusal codes with their own message: `invalid_credentials`, `over_request_rate_limit`,
`signup_disabled`, `user_already_exists`, `weak_password`; any other code or a failed request
gets the form's generic failure.

## Tests

Playwright on `desktop` and `mobile` (375×812), against `vite` on 127.0.0.1:15173 and against
`vite build` + `vite preview` on 127.0.0.1:15174 for `signin.spec.ts`; no Python, no other
server. Each spec is adapted from tradedss's and written first: run red, then the code that makes
it green.

- `tests/screen.ts` (Q25): in every awaited state, no horizontal overflow, no cut element, every
  request to 127.0.0.1, and every word with a digit on screen is served data (every `/api` JSON
  answer counts) or inside a `data-fixed` element; loading is spotted by `aria-busy="true"`; the
  gutter is read from the page's CSS.
- `tests/api.ts` (Q24): one fake per browser context for `/api/**`: one valid account, a fixed
  input per refusal code, the sign-in kept in a real `session` cookie, so `clearCookies` ends it
  (probed on Playwright 1.65.2: a fulfilled `Set-Cookie` sets the cookie and the next request
  carries it).
- `theme.spec.ts`, `font.spec.ts`: as tradedss's (dark first whatever the system's scheme, the
  toggle and its saved choice; Geist Mono from the bundle, root 18 px from sm, 16 px on a phone).
- `menu.spec.ts` (Q32): the menu's toggle, focus, reduced motion and links, starting at `#/`.
- `landing.spec.ts` (Q31): the hero, features, pricing, About and chat behaviour of tradedss's
  spec on the placeholder copy; the layout test keeps "each text block inside its cell, clear of
  the lines, the footer one row" and drops the reference-place assertions.
- `contact.spec.ts`: tradedss's four contact tests.
- `signin.spec.ts`: the guard and Login behaviour above, every refusal message, Log out, the
  hint's skeletons, the failed session request with Try again, and the document titled `sieve`
  and declared English.

## Order

1. Toolchain: `package.json` with the pins above, configs, `.gitignore`; `npm ci` and
   `npm run check` pass on a bare `main.tsx`.
2. `tests/screen.ts` and `tests/api.ts`.
3. Theme and font: specs red, then `index.html`, `styles.css`, `main.tsx` green.
4. Menu: spec red, then `routes.tsx`, `menu.tsx`, `App.tsx` green.
5. Landing: spec red, then `decoration.tsx` and the pages green.
6. Contact: spec red, then `form.tsx` and Contact green.
7. Sign-in: spec red, then `signin.tsx`, `load.tsx`, Login and Dashboard green.
8. README (what it is, Setup, Run, Checks, the /api contract) and CLAUDE.md (Q33: no
   `dangerouslySetInnerHTML`; relative `/api` only; no credential in browser code, `VITE_*`
   variables or tests; nothing loaded from another host; a new package by
   `npm_config_before=<7 days ago> npm install -E`).

## Checks

The README's Checks, each reported with its exit code; done when all exit 0:

```sh
npm ci
npm run check    # tsc --noEmit, oxlint --deny-warnings, prettier --check .
npm run build
npm test         # Playwright; once: npx playwright install chromium
```

Not run: sieve's own checks (Q17). No commit or push until the owner asks; this file goes when the
owner says.
