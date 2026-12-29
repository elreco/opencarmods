# Changelog

## Unreleased

- Preview the brush footprint when painting and erasing masks. Add tool shortcuts, size controls and consistent keyboard-accessible tooltips throughout the studio.

- Save completed Auto drafts locally and create a version after 15 idle seconds. Pin the original beside the scrolling history.
- Show progress and cancellation on the studio photo for backgrounds, variants and multi-view edits. Include cabin backgrounds at project creation.
- Preview privacy redactions on a copy, return to the source selection, and allow manual editing when local detection fails.
- Expand the catalog to 65 references. Add Enkei imports, paste and drop, vehicle search and updated identification models.

- New photos default to **Exterior**. Choose **Interior** per photo when importing cabin shots. Existing projects keep their photo types.
- Keep the selected version, unsaved render and fullscreen layout when switching views.

## 1.2.0 – 2026-12-18

[Open the studio](https://opencarmods.alexandrelecorre-pro.chatgpt.site) · [Guide en français](https://github.com/elreco/opencarmods/blob/main/docs/fr.md)

### Interior studio

- Add interior and exterior photos to the same project. An on-device classifier suggests the photo type. You can change it at import or in the studio.
- Customize seats, stitching, steering wheel, dashboard, inlays, lighting, door panels, headliner, flooring, pedals and console. Try interior styles or borrow details from a reference.
- Keep exterior surface edits within the detected silhouette. Cabin renders request the original view through the windows. Use Edit area for a strict boundary.

### Rendering, versions and sharing

- **Auto is on by default.** With an image model connected, a deliberate edit can send the full photo and references after a 1.2 second pause. Provider charges may apply. Turn Auto off to review each request before sending. Existing preferences are respected.
- Revisit saved settings in the editor, keep different local drafts per version and start from the original using the timeline + menu. Compare opens with the source and current image identified.
- Pick a provider in the redesigned connections panel. Adjust custom colors using the palette, HEX, RGB or the browser eyedropper where available. Applying a color commits one choice.
- Export images, comparisons and showroom clips with an optional OpenCarMods signature. Build sheets include the studio address.

### Windows

The optional Windows x64 archive is unsigned. Extract the complete folder before running OpenCarMods.exe. Check the SHA-256 digest against SHA256SUMS.txt. The web studio also works without installing the Windows app.

## 1.1.0 – 2026-12-18

[Open the studio](https://opencarmods.alexandrelecorre-pro.chatgpt.site) · [Guide en français](https://github.com/elreco/opencarmods/blob/main/docs/fr.md)

### Build once, compare angles

- Import up to 12 photos or extract up to eight frames from a walkaround clip on your own device. Add guided camera shots later.
- Keep drafts, original photos, before/after comparisons and version histories per angle. Apply an approved render to selected views with separate protection and explicit generation counts.
- Browse and reorder photos in Showroom, download a landscape or portrait slideshow and experiment with a rough local 3D volume from front and side silhouettes.
- Combine tint, calipers, trim, exhaust, mirrors and roof colors. Configure tires, brake discs, hood and grille.

### Studio and garage

- Full-quality automatic rendering is preselected and remembers your preference. Confirm once for the current inputs. Changing tools, opening panels and recalculating automatic protection keep your render session. The studio preserves the previous result while rendering and saves without a second generation.
- Choose one image editor for the studio, variants, backgrounds and views. Export the current result with a live before/after split. The header now separates the studio title from the three dialog buttons.
- Switch versions from the visible counter and inspect saved changes. Retry local detection after errors. Compensate for small, consistent camera shifts before applying a masked edit.
- Try nine editable styles, selective inspiration transfer, Explore variants, saved builds, community presets and build sheets.
- Search five online stores, import parts and plan a shopping list. Verify fitment with the manufacturer before buying.
- Protect unchanged areas automatically, change backgrounds, save provider connections and review changes before sending. Improved mobile controls, comparison alignment and catalog filters.
- Use manual ChatGPT transfer on the web or your ChatGPT session through Codex on Windows. The old pairing flow has been removed.

### Upgrading

Download a project backup before switching devices. Existing single-photo projects still open. Use 1.1 or later for multi-view archives. Save named drafts before export. AI calls use your selected provider and may cost credits. Cross-view details may vary.

The optional Windows x64 archive is unsigned. Verify its SHA-256 checksum, extract the entire folder and run `OpenCarMods.exe`. The app needs Codex installed and signed into ChatGPT for direct ChatGPT rendering.

## 1.0.0 – 2026-12-17

[Initial public release](https://github.com/elreco/opencarmods/releases/tag/v1.0.0) with the bilingual studio, photo edits, before/after previews, local garage, export and self-hosting.
