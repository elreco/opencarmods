// Compact outline icons share a 24-unit grid with the studio controls.
function symbol(d: string) {
  return function Icon() {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={d} />
      </svg>
    )
  }
}
export const Rim = symbol(
  'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM12 10V4.5M14 11.4l5.2-1.7M13.2 13.6l3.25 4.5M10.8 13.6l-3.25 4.5M10 11.4 4.8 9.7',
)
export const Aero = symbol(
  'M3 16H2v-3q0-2 2-2l4-1 4-3h5l4 4 1 1v4h-1M8 16h8M5.5 18.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5ZM18.5 18.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5ZM11 10h6M20 7h2',
)
export const Spring = symbol('M7 3h10M12 3v3M7 8l10-2M7 12l10-2M7 16l10-2M7 20l10-2M12 19v2M8 21h8')
export const Lamp = symbol('M13 5c12 0 12 14 0 14-3 0-3-14 0-14ZM2 9l5.5-2M2 14l5.5-2M2 19l5.5-2')
export const Wrap = symbol('M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4')

// The profiles are drawn from the hub outwards and repeated around the rim.
const spokes = [
  [5, 'M-7 -8 -5 -40 -3 -46H3L5 -40 7 -8Z'],
  [14, 'M-2 -8 -1.6 -46H1.6L2 -8Z'],
  [12, 'M-1 -8 -12 -44H-9L0 -16 9 -44H12L1 -8Z'],
  [10, 'M-6 -9 -12 -44 -4 -46 8 -45 6 -34 0 -11Z'],
  [5, 'M-5 -7 -8 -36 2 -38 5 -10Z'],
  [5, 'M-4 -9 -5 -25 -18 -42 -13 -44 0 -29 13 -44 18 -42 5 -25 4 -9Z'],
] as const
export function Wheel({ index }: { index: number }) {
  const [count, path] = spokes[index]
  const metal = 'metal-' + index
  return (
    <svg viewBox="-54 -54 108 108" className="rim" aria-hidden="true">
      <defs>
        <linearGradient id={metal} x1="0" x2="0.75" y1="0" y2="1">
          <stop stopColor="#727477" />
          <stop offset=".26" stopColor="#faf8f3" />
          <stop offset=".48" stopColor="#999a9a" />
          <stop offset=".65" stopColor="#67696a" />
          <stop offset=".93" stopColor="#d8d8d6" />
          <stop offset="1" stopColor="#777" />
        </linearGradient>
      </defs>
      <circle r="51" fill="#121315" stroke="#080808" strokeWidth="5" />
      <circle r="46" fill="#090a0d" stroke={'url(#' + metal + ')'} strokeWidth={index === 4 ? 13 : 5} />
      <circle r="27" fill="#18191c" stroke="#303134" strokeWidth="10" />
      <circle r="27" strokeDasharray="1 5" fill="none" stroke="#0a0a0b" strokeWidth="2" />
      <g fill={'url(#' + metal + ')'} stroke="#262626" strokeWidth=".7">
        {Array.from({ length: count }, (_, i) => (
          <path key={i} d={path} transform={'rotate(' + (360 * i) / count + ')'} />
        ))}
        <circle r="12" />
        <circle r="5" fill="#262628" stroke="#eee" />
      </g>
      {Array.from({ length: 5 }, (_, i) => (
        <circle key={i} cy="-8.5" r="1.6" fill="#222" transform={'rotate(' + 72 * i + ')'} />
      ))}
    </svg>
  )
}

// Muted guide lines give each part a position on the car.
const front = 'M5 18V12L8 9L11 4H25L28 9L31 12V18M9 10H27M9 13L13 14M27 13L23 14'
const profile =
  'M4 17H2V13L10 11L16 6H24L29 10H34V17H32M12 17H24M14 11H25M11 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0M31 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0'
const samples: Record<number, string[][]> = {
  3: [
    [front, 'M8 9H5L2 12V19H7V16M28 9H31L34 12V19H29V16M11 18H25'],
    ['M3 19V15L7 12H29L33 15V19H3ZM7 16H13M23 16H29', 'M2 3L4 6H32L34 3M11 6L13 12M25 6L23 12'],
    [front, 'M2 17V20L9 21H27L34 20V17M11 17H25'],
    [profile, 'M12 19H23L24 16'],
    [
      'M3 14V8L8 4H28L33 8V14M6 9H13M23 9H30',
      'M3 15H8L11 19H25L28 15H33M13 14L14 20M18 14V21M23 14L22 20',
    ],
    [front, 'M4 13L3 15V20H33V15L32 13M7 17H9M27 17H29M13 20L15 17H21L23 20'],
  ],
  4: [
    ['M3 22H33M4 18a8 8 0 0 1 16 0M8 17a4 4 0 1 0 8 0 4 4 0 1 0-8 0', 'M27 4V17M23 13L27 17L31 13'],
    ['M3 22H33M3 12a9 9 0 0 1 18 0M8 17a4 4 0 1 0 8 0 4 4 0 1 0-8 0', 'M27 4V17M23 8L27 4L31 8'],
    [
      'M9 2H27M9 22H27M18 2V5M18 19V22',
      'M12 5H24a3.5 3.5 0 1 1 0 7H12a3.5 3.5 0 0 1 0-7ZM12 12a3.5 3.5 0 0 0 0 7H24a3.5 3.5 0 0 0 0-7',
    ],
    ['M3 21H33M5 12L9 6H27L31 12M13 13H23', 'M5 19L8 11M31 19L28 11M13 17H23'],
  ],
  5: [
    ['M3 6H25L33 16H12Z', 'M9 9L14 13H27'],
    ['M3 4H33V20H3Z', 'M16 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M30 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0'],
    ['M3 6H25L33 17H12Z', 'M14 7L10 12M20 7L13 16M26 8L20 16M29 12L26 16'],
    ['M3 19V8L9 4H27L33 8V19Z', 'M6 10H30M6 10V14H12M30 10V14H24'],
    ['M3 8L10 6M3 13L10 11M3 18L10 16', 'M15 5C11 9 11 15 15 19C34 19 34 5 15 5ZM20 5V19'],
    [profile, 'M9 22H27M14 19H22'],
  ],
}
export function PartIcon({ category, index }: { category: number; index: number }) {
  const [context, part] = samples[category][index]
  return (
    <svg
      viewBox="0 0 36 24"
      style={{ width: 36 }}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={context} opacity=".68" strokeWidth="1.5" />
      <path d={part} strokeWidth="2.25" />
    </svg>
  )
}
