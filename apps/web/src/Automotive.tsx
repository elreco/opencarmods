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
