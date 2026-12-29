# OpenCarMods guide

[Open the studio](https://opencarmods.alexandrelecorre-pro.chatgpt.site) · [Overview](../README.md) · [Français](fr.md) · [Windows](https://github.com/elreco/opencarmods/releases/latest)

[Try it in one minute](#try-it-in-one-minute) · [One car, multiple views](#one-car-multiple-views) · [Find a direction](#find-a-direction) · [Exterior and interior in one project](#exterior-and-interior-in-one-project) · [Keep the car or the finish](#keep-the-car-or-the-finish) · [Parts & budget](#parts--budget) · [Bring your own AI](#bring-your-own-ai) · [ChatGPT](#chatgpt) · [Self-host](#self-host) · [Project notes](#project-notes)

## Try it in one minute

The [three-angle M4 comparison](https://opencarmods.alexandrelecorre-pro.chatgpt.site/try/?from=github) loads saved photos without a model or API key. Share copies the selected angle and slider position, or opens the device share sheet. No project data is included.

The current hosted comparison page runs without a visitor account or an API key and does not send the former Fly.io comparison count events. The studio stores projects and saved connections locally. If you request an AI render using a provider other than OpenRouter, the photo and your provided key are relayed through the hosted OpenCarMods server to your selected provider; no app-side storage or request-content logging is used. Your provider may charge for generation.

1. Choose a photo from your library or camera, drop a photo into the studio, paste with Ctrl/⌘ + V, or use the demo. Check the framing and orientation before importing. The three demo versions are existing photos.
2. Select a paint color and finish, then choose wheels and a suspension setup. **Your build** updates immediately. Each category keeps its own settings. Use **Add details** to refine selected changes, for example “keep the mirror caps black”.
3. In **Parts**, add up to three reference photos and pick their locations. Click a build row to edit it or the × to remove it.
4. Choose the image model in the header. It applies to studio edits, variants, backgrounds and other views. Turn **Auto** off to send one request with **Render now**. Use **Review changes** for optional checks. Progress appears on the main photo. The pinned **Original** thumbnail returns to the first photo. Scroll through the other versions or use **Compare** for a split view. You can also use **Manual transfer to ChatGPT**.
5. Auto keeps the completed draft in this browser, then saves a version after 15 seconds of inactivity in the studio. **Save version** does this immediately. Saving uses no AI credits. **Versions** shows the current position and total, including the original. Select a thumbnail to switch, or open **Versions** to see saved settings, change the background, rebuild, download or delete.
6. The garage saves versions and pending selections, including reference photos, in this browser. Download a PNG, JPEG, WebP or split image. Save named drafts before backing up with **Export → Save project file**. Reopen it with **New project → Open a saved project**.

**Auto is on by default.** With an image model connected, edits can send the full photo and references to that provider after a 1.2 second pause, including when you apply a style. Each generation may cost credits. Turn Auto off before editing to review every send. This device remembers the preference. Switching versions or opening a saved project does not start a generation. Stop cancels pending work. A request already sent can still be billed.

**Compare versions** puts the source and active image first. Selecting a reference opens the comparison. The timeline **+** starts a draft on the current photo or the original. Available saved controls appear in the form. Only new edits appear as pending. Rebuilding on the original restores recorded settings for review without sending anything.

The OpenCarMods signature is enabled by default for downloaded and shared pictures, comparisons and showroom clips. Switch it off in Export for an unbranded copy. Build sheets include the studio address. Source transfers and project archives keep their original pixels.

The last completed render stays visible while the next runs. **Export** uses the current completed render for images, build sheets and project files. Use the split switch to check the actual before/after image before downloading.

Interactive OpenAI renders request up to two partial frames with [streamed image edits](https://developers.openai.com/api/reference/resources/images/methods/edit). The timer measures elapsed time. Providers that only return a final image show the scan animation until the image arrives.

## One car, multiple views

Choose **New project** to add up to 12 views, together or one at a time. Use the picker, drag files or paste images with Ctrl/⌘ + V. The same shortcuts in **Views** add angles to the current project. You can also follow the camera guide, label angles and reorder shots. Import one playable video (2–120 seconds, up to 250 MB) to extract up to eight frames locally. Each view keeps its own original, edits, drafts and comparison.

1. Choose a look on one photo. Combine window tint, calipers, trim, exhaust, mirrors and roof independently. Find tires and discs under Wheels, hood and grille under Body kit.
2. Edits affect the active view. Choose **Save & apply to views** after an automatic render or **Apply to other views** from a saved version. On an untouched angle, **Use a look from another view** lets you pick a saved look and preselects the current angle. The form shows saved settings and parts separately from pending edits. Select other angles of the same type (exterior or interior), check the references and confirm the count. Each new angle uses one potentially billable generation. The studio reuses linked results and includes the approved image when the model has room. The studio starts from the prepared background on each selected branch, or the original if there is none. Details can vary between angles.
3. Open **Views → Showroom** to switch between **Before** and **After** for each view or export a silent slideshow locally. MP4 or WebM support varies by browser. The experimental 3D study estimates a rough, untextured volume from straight front and side views. Use photos to judge finishes and fit.

Save named configurations before exporting a project. A project includes saved views and originals. Use a single exported image to share a redacted result.

## Find a direction

Open **Style Studio** and pick OEM+, Track Edition, Stance, JDM, Blackout, Rally, Luxury, Restomod or Cyberpunk. Each replaces the draft and can start a render in Auto mode. Save a draft in the garage before replacing it. The [illustrative thumbnails](style-art.md) are bundled with the studio.

- **Inspiration** takes a second photo. Select paint, livery, wheels, body kit, ride height or the overall look. Matching controls are replaced. The render sends both photos to the provider, including in Auto mode. You can combine the inspiration with up to two part references.
- **Explore** compares three or four preset styles or interpretations of your own draft. Each uses the same working photo. Review the count and model before confirming. Each result uses a separate generation. Up to two requests run concurrently, or one with Codex. Stopping cannot reverse charges for requests already sent. Completed variants stay in Versions. Pick one to continue. Recent generation times are measured locally per model and quality over ten successful calls.
- **Vehicle details** lets you identify the selected exterior photo during import. Confirming returns to your photos before project creation. You can also identify the vehicle in Parts & budget. Confirm or correct the suggested model, generation, trim, year, color and existing changes. Local rules suggest styles for the profile. When the model identifies badges and plates, the studio shows estimated boxes for review. Tap any incorrect box to remove it. Automatic protection excludes those regions on the analyzed version. Detection can miss details.
- **Garage → Versions · Builds** shows the visual history. Save, duplicate or restore named drafts. Favorite versions, compare up to four saved images, or export a PNG build sheet. **Rebuild from original** combines available settings along the version history. Manual strokes, background edits and older photos without saved controls cannot be reconstructed. Always check the source photo and draft before sending.
- **Style Studio → Community** imports and exports local JSON. A style includes its thumbnail, controls and notes. See [contributing a style](../apps/web/src/community/README.md).

## Exterior and interior in one project

Mix cabin and exterior photos in the same project. New photos default to **Exterior**. Select a thumbnail and choose **Interior** below the photo for a cabin shot. Only that view changes. In the studio, **Interior** and **Exterior** switch between photos. If that view is missing, add a photo of the requested type or correct an existing one in **Views → Organize**. Photos added from the missing view screen use the selected type.

Customize seats, stitching, the steering wheel, dashboard, inlays, ambient light, doors, headliner, floor and center console. Interior styles and inspiration use cabin controls. Applying a look to other views stays within the same photo type. Background generation requests a matching scene through windows and open doors. The cabin editor requests preservation of the outside view and reduces small pixel changes locally. It cannot reliably identify glass. Use **Edit area** for a strict boundary.

## Keep the car or the finish

- **New project** defaults to **Private garage**. Check each photo’s type and the count before clicking **Create & render**. Each photo, including each interior, is sent in full to the selected provider in a separate, potentially billable request. The private garage requests matte flooring and contact shadows. The model adjusts reflections and lighting in a single image. Each finished render opens automatically. The original stays in **Versions**. Framing and details can change. For a local project, select **Original background · No AI** and choose **Create project**. For untouched angles in an existing project, use the background button in **Views**.
- To keep the original car pixels when changing one background, use **Versions → Change background**. The browser refines edges using local color differences after finding the car with [DeepLab v3 Pascal VOC](https://www.kaggle.com/models/tensorflow/deeplab/TfJs/pascal-1-quantized). Green marks protected pixels. A gradual transition along the car’s edge helps prevent the old background from showing through. **Adjust** opens optional corrections. If detection is ambiguous, retry locally or choose a clearer photo before generating. The studio restores the protected region over the result and saves a separate version. Incorrect cutouts can leave seams or missing details.
- In **Edit area**, the circle shows the actual brush diameter at the current zoom. Use **B** for the brush, **E** for the eraser, **R** for a rectangle and **Ctrl/⌘ + Z** to undo a stroke. Resize with **[** and **]**, **Alt + mouse wheel** over the photo or the slider. The size readout uses pixels in the source image. On touchscreens, move the slider for a preview. The green background protection editor has the same brush and eraser controls.
- When you change the edit area with an unsaved render, **Save version & continue** keeps a copy in the timeline. You continue editing the same base with your current choices. Changing modes alone sends no request.
- To try a body kit over a wrap, save the wrap as a version first. Other pending edits are regenerated together. **Auto protection** finds the car in a local browser worker, then estimates and combines the regions needed for your edits. No extra generation request is made. Blue briefly highlights the editable area and appears again before confirmation. No tracing is needed. Under **Adjust** or the photo lock, use **Flip side** if the orientation is wrong, **Edit area** for optional corrections, or **Full image** to turn protection off. Manual edits take precedence. Blue marks the only editable area. Detection can be imprecise. If detection fails, generation pauses. Retry locally, paint the area yourself, or explicitly choose **Full image** for an unrestricted edit. Manual background edits require an outline. Automatic placement does not. The studio takes all pixels outside the selection from the working photo, including during intermediate frames. A text request alone cannot guarantee preservation.
- Right-click a version or select it and open **…** to download it, change the background or delete it after confirmation. The original is protected. Deleting a version leaves other renders intact.

Preview size and stance are visual approximations. Check physical fitment independently. Models may change details or miss part geometry. The model still receives the full working photo.

## Parts & budget

Open **Shop** in the header, or choose **Browse catalog** in Wheels, Wrap, Body kit or Parts. Browse 65 references from OZ Racing, Enkei, 3M, ORACAL and Maxton Design, filter by diameter and finish, and save favorites. Choose **Try on my car** to stage a part for the next render. Auto mode can start a render after this selection.

- **Catalog → Online stores** searches the public WooCommerce Store API of five independent stores for wheels, wraps and bodywork. Pick a store and search by product name. Use the vehicle shortcut to search for its make and model. This does not verify fitment. Available photos, SKUs and prices come from that store. This search needs no AI key and sends no car photo. Verify compatibility and usage rights with the seller.
- **Import** reads supported OZ Racing, Enkei and Maxton Design product pages. Paste or drop a photo directly into Import. For other stores, keep the HTTPS link and add a reference photo or product details. Check variants and prices before saving.
- **Vehicle** accepts manual details or a separately confirmed, potentially billable image analysis. Review the suggestion before saving. Only the two documented Golf splitter applications have match rules. A match is not a mechanical guarantee.
- **Shopping list** lets you add products from the draft or current render, adjust quantities and prices, and download CSV subtotals by currency. Unknown prices remain visible.
- [Catalog sources, pack format and matching rules](catalog.md)

## Show a build to a client

On the web, choose **Connect AI → Continue with OpenRouter** to authorize your account without copying a key. Renders use your provider credits. On a shared computer, remove the connection with **Forget** after your session.

Save the render as a version, then open **Export → Client presentation · Before & after**. Add a logo, shop name and contact details, check the preview and download the white-label PNG. The studio itself and standard build sheets retain OpenCarMods branding. It pairs the original photo with the selected version and lists saved changes. Check for visible plates or personal details before sharing. Branding stays in this browser. Use Clear branding on a shared computer. Exporting uses no AI credits.

## Bring your own AI

Open **Connect AI**, choose a provider and select a model. The same model handles automatic and one-off renders. OpenRouter checks a curated shortlist against its live catalog, with a built-in offline fallback. Your selection survives the authorization redirect. Other providers use curated lists, and access depends on your account.

| Connection | How it works |
| --- | --- |
| [OpenRouter](https://openrouter.ai/docs/guides/overview/auth/oauth) | OAuth with PKCE or a personal API key. Browser requests go directly to OpenRouter. The model list comes from its image catalog. |
| [OpenAI](https://developers.openai.com/api/reference/resources/images/methods/edit) | Personal API key and GPT Image edits via the server. API charges are separate from ChatGPT. |
| [Gemini](https://ai.google.dev/gemini-api/docs/image-generation) | Google API key and an image-capable Gemini model via the server. |
| [Claude](https://support.claude.com/en/articles/9002504-can-claude-produce-images) | Optional photo analysis and prompt refinement with an Anthropic key or via OpenRouter. This makes a separate request only after confirmation. Review the revised text and choose an image model for the render. |
| ChatGPT | Manual transfer on the web or an existing Codex session in the optional Windows studio. |
| Custom | Self-hosters can set a fixed OpenAI-compatible image edit endpoint. |

Connections and models are saved automatically in this browser profile. API keys are encrypted with AES-GCM in a separate IndexedDB database with non-extractable Web Crypto keys. Anyone using this profile or running scripts on this origin can use the stored connection. Choose **Forget** to remove a saved connection and close other open tabs on a shared device. Clear site data only after backing up projects. The relay processes keys, prompts and photos in memory without saving them. Only use a server you trust. External providers have their own retention policies.

### Choosing an image editor

- [OpenAI Image API](https://developers.openai.com/api/docs/guides/image-generation) offers GPT Image 2.6 Sunburst for detail or Flare for fast edits. Token costs vary. Partial frames can add to the total.
- [Google image editing](https://ai.google.dev/gemini-api/docs/image-generation) offers Nano Banana 3 and Gemini 3 Pro Image. [Standard output prices](https://ai.google.dev/gemini-api/docs/pricing) are examples for 1K images, excluding input costs.
- The [shortlist](../apps/web/src/editors.ts) is based on documented editing capabilities. It is not a benchmark. Pricing hints were checked in December 2026. Verify current rates with the provider. If your saved model is no longer offered, choose another in **Connect AI** before generating. Your key stays saved.

## ChatGPT

On the web, choose your changes, then **Connect AI → ChatGPT → Prepare transfer**. Copy the brief, download the source and attach it and your references in ChatGPT. Import the result back into the studio. The web app never reads your local ChatGPT session.

For direct rendering, install [Codex](https://developers.openai.com/codex/auth/) and sign in with ChatGPT. Download the [portable Windows x64 ZIP](https://github.com/elreco/opencarmods/releases/latest), compare the PowerShell `Get-FileHash` SHA-256 value with `SHA256SUMS.txt`, extract the entire folder and start `OpenCarMods.exe`. The app is unsigned.

To build from source instead, use Node.js 22.16+.

```sh
npm ci
npm run desktop:build
```

Open `apps/desktop/dist/OpenCarMods/OpenCarMods.exe` or double-click `OpenCarMods.cmd`. Keep the executable with its adjacent files. The app detects your Codex session and runs the [Codex App Server](https://developers.openai.com/codex/app-server) over standard input and output. If needed, use **ChatGPT · Codex → Continue with ChatGPT**. Image availability depends on your plan, installed Codex version and quota. Codex may keep generated images. Set `CODEX_BIN` to override the executable and `OCM_RENDER_DIR` to choose a render location. Windows uses drive D when available.

The app and site have separate local garages and saved connections. Transfer projects with an exported .opencarmods file. The desktop app uses the public OpenCarMods relay for supported stores and API providers other than OpenRouter, which receives direct requests. Codex handles its own requests. Download a newer release or rebuild from source to update.

## Self-host

Run these commands from a clone with Node.js 22.16+.

```sh
npm ci
npm run build
npm start
```

Visit [localhost:8080](http://localhost:8080). For development, run `npm run dev` and open [localhost:5173](http://localhost:5173). To use Docker instead, run the following commands.

```sh
docker build -t opencarmods .
docker run --rm -p 127.0.0.1:8080:8080 opencarmods
```

Use HTTPS for a network deployment. Set `OCM_IMAGE_ENDPOINT` on your own server to a trusted full edits URL accepting multipart image arrays and returning base64. Set `OCM_IMAGE_MODEL` for its model ID. Never embed personal credentials in client builds.

## Project notes

- The image editor normalizes orientation, removes metadata and limits the working image to 2400 pixels on its longest side. AI inputs are resized to at most 1800 pixels. Maximum upload is 25 MB per image.
- **Edit area → Redact…** previews a black privacy mask. Confirm to create a copy or go back to your selection. On the copy, **Edit before redaction** returns to its source. Earlier versions and full project archives still contain the original. Use a single exported image when sharing a redacted photo.
- Browser storage can be cleared or evicted. Project files include saved versions, prompts, vehicle profile, selected products and shopping links. They omit API keys, uncommitted changes and temporary reference uploads.
- [Architecture and API](architecture.md) · [Validation and limitations](validation.md) · [Security](../SECURITY.md) · [Roadmap](../ROADMAP.md)
- [Apache 2.0](../LICENSE) for the application. The Porsche examples are AI-generated illustrations. The BMW demo uses licensed photographs and AI edits. Vehicle names and marks belong to their owners. No affiliation or endorsement is implied. [Asset notes](assets.md).
