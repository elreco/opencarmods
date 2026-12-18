import type { Style } from './styles'
export function Tile({ style: s }: { style: Style }) {
  const n = s.art ?? 0
  if (!s.thumbnail && s.mods[19]) {
    const leather = s.mods[19].hex,
      stitch = s.mods[28]?.hex || s.mods[23]?.hex || '#bbbbbb'
    return (
      <span className="lookArt leatherArt" style={{ backgroundColor: leather, color: stitch }}>
        <i />
        <i />
      </span>
    )
  }
  return s.thumbnail ? (
    <img className="lookArt" src={s.thumbnail} alt="" />
  ) : (
    <span
      className="lookArt"
      style={{ backgroundPosition: (n % 3) * 50 + '% ' + Math.floor(n / 3) * 50 + '%' }}
    />
  )
}
