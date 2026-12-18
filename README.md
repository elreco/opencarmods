# OpenCarMods

**Preview car mods on your own photo with AI.**

[Open the studio](https://opencarmods.fly.dev) · [Français](docs/fr.md) · [Self-host](#self-host) · [Contribute](CONTRIBUTING.md) · [Discuss a build](https://github.com/elreco/opencarmods/discussions)

![The OpenCarMods studio with paint samples, an orange 911 and three versions](docs/studio.jpg)

Try a different finish, swap a wheel design, lower the ride height or bring in a photo of a real part. OpenCarMods is an English and French web app. It works without an OpenCarMods account. Planning a build is free. Rendering the changes uses your own image provider and may cost credits.

## Try it in one minute

1. Choose a photo from your library or camera, drop a photo into the studio, paste with Ctrl/⌘ + V, or use the demo. Check the framing and orientation before importing. The three demo versions are existing photos.
2. Select a paint color and finish, then choose wheels and a suspension setup. **Your build** updates immediately. Each category keeps its own settings. Use **Add details** to refine selected changes, for example “keep the mirror caps black”.
3. In **Parts**, add up to three reference photos and pick their locations. Click a build row to edit it or the × to remove it.
4. For a lighter test, choose **AI preview**. Review the model and photos before sending. **Keep preview as base** saves that image as a version without a second request.
5. For full quality, choose **Review changes**. Check the images, automatically generated instructions and destination. Connect an image provider and confirm with **Send & generate** for one combined render. You can also use **Manual transfer to ChatGPT**. The full render starts from the working photo and may differ from the preview.
6. The garage saves versions and pending selections, including reference photos, in this browser. Download a PNG, JPEG, WebP or split image. Back up the entire project with **Export → Save project file**. Reopen it with **Upload photo**.

**Auto preview** is off by default. Enabling it for a photo allows further paid requests after a 1.2 second pause in changes. Finish editing details with **Done** to resume. Stop it on the canvas. Changing the source, reference photos, mask or connection disables it. Cancellation may still incur charges. The last four previews are cached in memory for the current inputs.

Previews use the connected GPT Image model at low quality with OpenAI or Gemini 3.1 Flash Image at 512 resolution with Google or OpenRouter. The final model selection stays unchanged. Codex and custom endpoints use the normal review flow.

OpenAI previews request up to two partial frames with [streamed image edits](https://developers.openai.com/api/reference/resources/images/methods/edit). The timer measures elapsed time. Providers that only return a final image show the scan animation until the image arrives.

### Keep the car or the finish

- To place the car in a different setting, choose **Background** during import or **Versions → … → Change background**. The browser finds cars locally with [DeepLab v3 Pascal VOC](https://www.kaggle.com/models/tensorflow/deeplab/TfJs/pascal-1-quantized). Green marks pixels to keep. Correct edges, spoilers, glass and mirrors with the brush. If detection fails, brush in the car manually. One confirmed edit sends the full photo. The studio restores the protected region over the result and saves a separate version. Incorrect cutouts can leave seams or missing details.
- To try a body kit over a wrap, first save the wrap as a full render or freeze its preview with **Keep preview as base**. Other pending edits are regenerated together. **Auto protection** estimates an editable area when your pending changes are limited to wheels, body kits or supported references (wheels, bumpers, spoiler, side skirts, diffuser and exhaust). The browser finds the car silhouette locally in a worker and estimates the region from the requested part. No additional generation request is made. Check the blue area before sending. Use **Flip side** if the orientation is wrong, **Adjust** for optional corrections, or **Full image** to turn protection off. Manual edits take precedence. Blue marks the only editable area. Detection can be imprecise. Global changes like paint and unsuccessful cutouts can leave the entire photo editable. The studio takes all pixels outside the selection from the working photo, including for masked previews. A text request alone cannot guarantee preservation.
- Right-click a version or select it and open **…** to download it, change the background or delete it after confirmation. The original is protected. Deleting a version leaves other renders intact.

Preview size and stance are visual approximations. Check physical fitment independently. Models may change details or miss part geometry. The model still receives the full working photo.

## Parts & budget

Open the bag beside **Versions**, or choose **Browse catalog** in Wheels, Wrap, Body kit or Parts. Browse the independent pilot catalog, filter by diameter and finish, and save favorites. Choose **Try on my car** to stage a part for the next preview or render. This step does not contact an AI.

- **Import** reads supported OZ Racing and Maxton Design product pages. For other stores, keep the HTTPS link and add a reference photo or product details. Check variants and prices before saving.
- **Vehicle** accepts manual details or a separately confirmed, potentially billable image analysis. Review the suggestion before saving. Only the two documented Golf splitter applications have match rules. A match is not a mechanical guarantee.
- **Shopping list** lets you add products from the draft or current render, adjust quantities and prices, and download CSV subtotals by currency. Unknown prices remain visible.
- [Catalog sources, pack format and matching rules](docs/catalog.md)

## Bring your own AI

Open **Connect AI**, choose a provider and select a model. The hint tells you which model handles previews. OpenRouter loads a live catalog with a built-in fallback. Your selection survives the authorization redirect. Other providers use curated lists, and access depends on your account.

| Connection | How it works |
| --- | --- |
| [OpenRouter](https://openrouter.ai/docs/guides/overview/auth/oauth) | OAuth with PKCE or a personal API key. Browser requests go directly to OpenRouter. The model list comes from its image catalog. |
| [OpenAI](https://developers.openai.com/api/reference/resources/images/methods/edit) | Personal API key and GPT Image edits via the server. API charges are separate from ChatGPT. |
| [Gemini](https://ai.google.dev/gemini-api/docs/image-generation) | Google API key and an image-capable Gemini model via the server. |
| [Claude](https://support.claude.com/en/articles/9002504-can-claude-produce-images) | Optional photo analysis and prompt refinement with an Anthropic key or via OpenRouter. This makes a separate request only after confirmation. Review the revised text and choose an image model for the render. |
| ChatGPT | Pair the optional local Codex connector below. Availability depends on your CLI version, workspace and image quota. |
| Custom | Self-hosters can set a fixed OpenAI-compatible image edit endpoint. |

Connections and models are saved automatically in this browser profile. API keys are encrypted with AES-GCM in a separate IndexedDB database with non-extractable Web Crypto keys. Anyone using this profile or running scripts on this origin can use the stored connection. Choose **Forget** to remove a saved connection and close other open tabs on a shared device. Clear site data only after backing up projects. The relay processes keys, prompts and photos in memory without saving them. Only use a server you trust. External providers have their own retention policies.

## ChatGPT

For the hosted studio, [download the connector](https://opencarmods.fly.dev/OpenCarMods-Connector.zip), extract the archive, and open **OpenCarMods.cmd** on Windows or run `sh OpenCarMods.command` on macOS/Linux. Sign in to Codex first and install Node.js 22.16+. The launcher opens the studio with a single-use code in the URL fragment. Allow local network access when prompted. Keep the connector open. Reloads reconnect with a browser signing key. Windows also checks the installed Codex app for the CLI.

To run from source, use a computer with Node.js 22.16+ and the [Codex CLI](https://developers.openai.com/codex/cli) available on PATH. The connector uses the [Codex App Server](https://developers.openai.com/codex/app-server) over stdio. No local image model or dedicated GPU is needed.

```sh
git clone https://github.com/elreco/opencarmods.git
cd opencarmods
npm ci
codex login
npm run connector
```

If Codex is already signed in with ChatGPT, skip login. In the studio on the same computer, open **Connect AI → ChatGPT · Codex**. Enter the one-time pairing code printed in the terminal and allow local network access. The connector listens only on 127.0.0.1 port 49381. Stop it with Ctrl+C. Restart it to pair another browser. The repository also includes a Windows launcher at its root.

For a self-hosted site, set `OCM_ORIGIN` to its exact origin before starting the connector. Set `CODEX_BIN` to override the executable. Set `OCM_RENDER_DIR` to redirect new Codex image directories to another drive. The optional Windows launcher `apps/connector/start.ps1` uses D: when present. Codex may keep generated images on disk. Use manual transfer if your browser blocks local connections.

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
- **Edit area → Black out** blacks out a selection in a new version. Check the preview before sending. Earlier versions and full project archives still contain the original. Use a single exported image when sharing a redacted photo.
- Browser storage can be cleared or evicted. Project files include saved versions, prompts, vehicle profile, selected products and shopping links. They omit API keys, uncommitted changes and temporary reference uploads.
- [Architecture and API](docs/architecture.md) · [Validation and limitations](docs/validation.md) · [Security](SECURITY.md) · [Roadmap](ROADMAP.md)
- [Apache 2.0](LICENSE) for the application. The demo images are AI-generated illustrations. Vehicle names and marks belong to their owners. No affiliation or endorsement is implied. [Asset notes](docs/assets.md).
