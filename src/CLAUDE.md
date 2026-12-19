# Frontend (`src/`)

- `app/`: app root, providers, routing
- `features/<name>/`: one folder per business feature, holding its components, hooks and types
- `components/`: UI shared by two or more features
- `lib/`: shared non-UI code (API client, formatting)
- `styles/`: `tokens.css` (copied from the mobile app) and `global.css`

## Conventions
- Function components, named exports. Component files are `PascalCase.tsx`.
- Tests sit beside the code as `*.test.tsx`.
- Features do not import from each other; move shared code to `components/` or `lib/`.
- No `any`, no `dangerouslySetInnerHTML`, no remote scripts, fonts or styles (CSP blocks them in production).
- Do not keep tokens in `localStorage`.

## Design rules
Every screen follows these, so the app feels like one product. Values live at the top of
`styles/global.css`; never write raw px or colours in a component.

- **Spacing** (`--s-*`, 4px steps): 4/8 inside a control or between an icon and its words,
  12/16 between items in a group, 24 between groups and as card padding, 32 page padding.
  The bigger the gap, the more separate the things are.
- **Type** (`--t-*`): page title 28, section title 17, body 15, controls and tables 14,
  secondary text 13, labels 12 in capitals. One page title per page; sections use `Section`.
- **Colour has one meaning everywhere**: indigo = brand, selected, taken bed; green = money in,
  empty bed, done; red = money due, danger; amber = needs your action (waiting, leaving).
  Neutral warm greys for everything else. Never colour alone: always an icon or a word too.
- **Icons**: Material icons only (`react-icons/md`). An icon always has a visible word next to
  it or a tooltip; a page uses the same icon as its menu item; section titles sit beside a
  tinted icon tile.
- **Motion**: only opacity and transform, under 0.6s, and none when the person asks for reduced
  motion.
