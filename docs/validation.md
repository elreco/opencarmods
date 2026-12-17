# Release validation

## Live image edits

The Windows test computer ran Codex CLI 0.178.0-alpha.5 signed in with ChatGPT. We paired a Chromium session with a loopback connector, sent the displayed brief and verified the resulting image appeared in version history. These examples used the demo photos. Visitors' images are never used as test inputs.

### Reference-based wheel swap

The Parts tool received the orange car and a reference photo of the blue car. The requested change was to fit the silver five-spoke wheels and keep the original paint. This was an end-to-end local browser and connector test.

![Orange vehicle with silver wheels from the reference](reference-result.png)

### Multi-part visual brief

The public site connected to the companion on the same PC. The Prompt tool received this instruction.

> Apply two bold black racing stripes to the orange car, a carbon widebody kit and splitter, slightly lowered stance, illuminated white LED running lights and red brake calipers. Preserve all background and camera details.

![Result shown by the public studio](live-result.png)

The demo colors were also generated via the connector. See [asset notes](assets.md). Generative editing can change the appearance, framing and scale of real components. A visual match does not establish a physical fit.

## Local checks

- Twelve different exterior photographs covering front, side, rear three-quarter and portrait compositions were imported in Chromium. A local brush edit changed the center and left zero changed pixels outside the tested brush bounding box on each photo.
- Playwright covers local paint, selected body and wall pixels, persistence, the comparison slider, side-by-side mode, export, reimport, mobile layout, language switching, masking, redaction and undo on Chromium, Firefox and WebKit. It intercepts the paid edit request in the consent test.
- A separate Chromium test takes the first visit offline after service worker installation and checks that paint still works. AI services require connectivity.
- Node tests exercise provider request construction, output parsing, origin restrictions, error handling, health and relay response normalization with fixture data.
- The live OpenRouter catalog loaded in a fresh browser session. OpenRouter OAuth and metered API calls for OpenRouter, OpenAI, Gemini and Claude have not been independently validated with personal keys. Provider models and quotas change over time.
- The mobile checks use emulated viewport sizes. Physical iOS and Android camera, sharing and installation behavior still need device coverage.

## Reproduce

Run `npm run build`, `npm test`, `npx playwright install` and `npm run e2e`. Point BASE_URL at an existing HTTPS deployment to repeat the browser tests there. No credentials are required for these tests. To reproduce the live generation checks, connect an eligible Codex session and review each generation request before sending it.
