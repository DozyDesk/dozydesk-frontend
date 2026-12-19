import { useId } from 'react';

/**
 * The DozyDesk house, as lines instead of a picture so it can draw itself.
 * Each line is drawn thick, then cut out thinner, to keep the hollow outline of the logo.
 * Order matters: the lines are drawn one after another in this order on hover.
 */
const LINES = [
  // House: walls and roof
  'M170 330 V207 H138 L240 138 L342 207 H310 V330',
  // Floor inside
  'M200 286 V330 H300',
  // Head
  'M240 172 C226 172 218 184 218 198 C218 214 228 226 240 226 C252 226 262 214 262 198 C262 184 254 172 240 172 Z',
  // Shoulders
  'M206 262 V250 C206 238 216 232 228 232 M252 232 C264 232 274 238 274 250 V262',
  // Hands
  'M216 252 V266 M264 252 V266',
  // Desk with a laptop
  'M208 278 H232 V268 H248 V278 H292 V318 H208 Z',
];

export function AnimatedLogo() {
  // A plain id: some browsers do not accept React's id characters inside url().
  const mask = `logo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const lines = (width: number, colour: string) => (
    <g
      className="logo-lines"
      fill="none"
      stroke={colour}
      strokeWidth={width}
      strokeLinejoin="round"
      strokeLinecap={colour === '#fff' ? 'square' : 'butt'}
    >
      {LINES.map((d) => (
        <path key={d} d={d} pathLength={1} />
      ))}
    </g>
  );

  return (
    <svg className="logo-draw" viewBox="122 124 236 222" role="img" aria-label="DozyDesk">
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="480" height="480">
          {lines(11, '#fff')}
          {lines(6, '#000')}
        </mask>
      </defs>
      <rect x="0" y="0" width="480" height="480" fill="currentColor" mask={`url(#${mask})`} />
    </svg>
  );
}
