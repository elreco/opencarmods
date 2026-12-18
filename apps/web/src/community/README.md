# Community styles

1. Open **Styles → Community**. Start with a preset or adjust the studio controls yourself. Enter a name, save the style and download its JSON from the card.
2. Open the JSON and check the thumbnail and notes. The thumbnail is made from the working photo. Remove personal data and replace private photos with a bundled art index. Use only material you can publish under the repository license. The separate inspiration and part photos stay out of style packs.
3. Put your JSON in this folder under a unique filename. See [coastal.json](coastal.json). Test it with **Import styles**, run `npm test` and submit a pull request. Accepted packs appear in Community at build time. The app does not fetch unreviewed content or post to GitHub automatically.

A pack uses `opencarmods.styles.v1` with 1–24 styles. The browser accepts files up to 2 MB. Include a name up to 48 characters and a nonempty mods object. Optional refinements are plain text up to 360 characters, visible before rendering. Add an author, art from 0 to 8 in gallery order or a JPEG, PNG or WebP data URL thumbnail up to 250,000 characters.

| Key | Control | Values |
|---|---|---|
| 0 | Paint | Finish option and hex |
| 1 | Wrap | Pattern option and hex |
| 2 | Wheels | Design option, hex and amount in inches |
| 3 | Body kit | Part option |
| 4 | Stance | Setup option, amount in mm and camber in degrees |
| 5 | Lighting | Light option and hex |
| 6 | Legacy detail | Migrated to keys 9–14 on load |
| 9–14 | Tint, calipers, trim, exhaust, mirrors, roof | Each uses option 0–2 and optional hex |
| 15 | Tires | Option 0–3 |
| 16–18 | Discs, hood, grille | Each uses option 0–2 |

Option numbers start at zero and follow [studio order](../options.ts). The shared [validator](../../../../packages/core/styles.mjs) rejects unknown settings, invalid options and remote image URLs. Never include API keys, scripts or project archives.
