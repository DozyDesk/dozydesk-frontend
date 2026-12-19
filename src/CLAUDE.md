# Frontend (`src/`)

- `app/`: app root, providers, routing
- `features/<name>/`: one folder per business feature, holding its components, hooks and types
- `components/`: UI shared by two or more features
- `lib/`: shared non-UI code (API client, formatting)
- `styles/`: global styles
- `test/`: shared test helpers

## Conventions
- Function components, named exports. Component files are `PascalCase.tsx`.
- Tests sit beside the code as `*.test.tsx`.
- Features do not import from each other; move shared code to `components/` or `lib/`.
- No `any`, no `dangerouslySetInnerHTML`, no remote scripts, fonts or styles (CSP blocks them in production).
- Do not keep tokens in `localStorage`.
