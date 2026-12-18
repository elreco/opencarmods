import type { Style } from './styles'
export function Tile({ style: s }: { style: Style }) {
  const n = s.art ?? 0
  return s.thumbnail ? (
    <img className="lookArt" src={s.thumbnail} alt="" />
  ) : (
    <span
      className="lookArt"
      style={{ backgroundPosition: (n % 3) * 50 + '% ' + Math.floor(n / 3) * 50 + '%' }}
    />
  )
}
