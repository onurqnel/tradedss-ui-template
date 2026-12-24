# sieve-template CLAUDE.md

- No `dangerouslySetInnerHTML`; `react/no-danger` fails `npm run check`.
- The API only by relative `/api` URLs.
- No credential in browser code, `VITE_*` variables or tests.
- Nothing loaded from another host: fonts and assets come from the bundle.
- Add a package with `npm_config_before=<date> npm install -E <package>`, `<date>` 7 days before
  today.
