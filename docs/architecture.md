# Architecture

The browser owns the project. A stateless Fastify process serves the built Vite application and forwards selected API calls. The optional Windows build bundles the web UI and communicates with Codex over stdio through isolated Electron IPC. The website supports manual ChatGPT transfer. No server database, cloud photo storage or GPU worker is required.

## Photo pipeline

1. Inspect the file signature, decode through the browser and re-encode on a canvas, dropping metadata. Keep the working copy in IndexedDB. AVIF requires a compatible decoder. Limit each upload to 25 MB and 55 million decoded pixels.
2. Estimate edit areas from local DeepLab segmentation in a Web Worker. Use precomputed profiles for the three demo images. For background replacement, retain the dominant car and restore its protected pixels after generation. Collect normalized brush points and eraser strokes for optional compositing or local redaction. Each project keeps a browser-only draft with a selection per category, part photos and mask strokes. Changing the source version clears its mask. Export validation strips the draft.
3. Build the English edit brief from the selected settings and reference locations. Display the exact read-only instructions for review. Claude can refine them on a separate opt-in request. In manual mode, confirm once to send all edits to the image provider. A synchronous in-flight guard blocks duplicate submissions. Cancellation and errors preserve the draft without automatic retries. A single render appends one version and clears the draft. Automatic results stay in memory until the user saves one.
4. Send JPEGs up to 1800 pixels for the source and 1024 for each reference. A provider receives the entire working frame. The mask stays on the client. The provider can change areas outside the mask in its intermediate output.
5. Fit the returned image to the working canvas. For a masked final edit, estimate a small global translation from protected pixels. Use the strongest textured patch per grid cell and zero-mean normalized cross-correlation. Require at least six unambiguous matches, 80% agreement, broad spatial coverage and measurable improvement over zero displacement. Reject search-boundary hits. Never warp or rescale individual parts. If the estimate is inconclusive, leave the fit unchanged. Composite only the selected area. Background changes instead restore the original car pixels. Export the version in PNG internally. For large changes in aspect ratio, inspect alignment before saving or sharing.
6. Reopen or fork any saved version. Project format 1 is a ZIP with a stored project.json containing title, format, index and an array of image, name and optional prompt, source index and product fields. The project can include a confirmed vehicle and shopping list. Named configurations and new rendered versions carry validated controls and may include reference photos, measured generation time, version favorites and protected rectangles. API keys, local pack libraries, the active unsaved draft and standalone shopping photos stay out of project files. At most 100 versions and 100 MB of uncompressed JSON. Built-in images are identified by their bundled paths.

## Style and variant lifecycle

The built-in gallery uses a single WebP sprite. JSON packs under apps/web/src/community are bundled by Vite and validated by the same schema as imports. Style application is a deliberate edit and can trigger automatic rendering. Inspiration is the last reference in the image array so numbered part references stay stable. Choosing a particular feature clears conflicting controls.

Explore freezes the source for each batch, checks the version limit, obtains a shared outline and starts up to two workers. Codex has a single active edit. A failure prevents new jobs from starting. Each successful result appends a version independently of the currently selected image. Rebuilding follows earlier source indices only and never resends a prior prompt automatically.

## Rendering lifecycle

The studio uses the chosen model and the same working input sizes for both paths. Vehicle images are capped at 1800 pixels and references at 1024 pixels. The relay accepts the legacy quick flag for older clients. New interactive OpenAI requests set progress independently of quality and can receive two sanitized partial frames. Saving a completed result needs no model call.

Auto is enabled by default. Edits schedule an image request after 1.2 seconds. Dialogs, open color pickers, text editing and hidden tabs suspend the timer. Requests run one at a time. The studio caches up to four results in memory per active input set. A completed Auto draft also keeps its image in IndexedDB. New settings invalidate that image. After 15 idle seconds the active result becomes a version without a second request. Navigation resets pending requests and restores separate drafts per version. Saved settings follow the source chain. The comparison defaults to the direct source, falling back to the original or the most recent version when the original is active.

New views default to exterior. Users set the type per photo at import or in Organize. Adding photos from the missing-view screen assigns the requested type. Import does not run a classifier or call a provider. Interior control IDs occupy 19–31. Cabin edits use conservative alignment and a soft difference threshold for minor drift. Window boundaries are not segmented. Exterior surface masks intersect the detected foreground. Geometry changes can extend beyond it. Only explicit scene changes request a new setting.

## Network contracts

| Route | Request | Result |
| --- | --- | --- |
| GET /health | None | ok and version from REVISION |
| GET /api/providers | None | Model defaults, plus custom only when configured |
| POST /api/product | Supported HTTPS product URL | Product metadata and an optional raster reference via a fixed manufacturer connector |
| POST /api/identify | Provider, provider key and JPEG photo | Validated vehicle suggestion for review |
| POST /api/edit | JSON with provider, model, key, prompt and an array of 1–4 JPEG, WebP or PNG data URLs | image as a data URL or prompt for Claude |
| POST /api/catalog | Allowed store ID, search term and page | Public WooCommerce product cards |
| GET /api/part-photo | Allowed store ID and constrained media path | Size-limited raster photo |

The public relay has a 16 MiB request cap, per-IP limits, a concurrency cap of three provider calls and a 210-second upstream timeout. Cancellation does not guarantee a refund. Never pass a destination URL in request data. Only administrators set OCM_IMAGE_ENDPOINT.

## Adding a provider

Start with the validation, request builder and response normalizer in `packages/core/providers.mjs`. Supply a fixed endpoint and avoid redirects. Add the user-visible model ID, transport and credential help in the web client. Include a test fixture for rejection, empty results and multiple references. Use the existing credential vault and never include credentials in projects. Do not retry a billable generation against a different provider automatically.

## Operations

Node.js 22, Docker, a single Fly Machine with 512 MB in cdg and automatic stop/start. The health endpoint reports the deployed code revision. The CI workflow tests pull requests with read-only permissions. On application changes to the main branch it deploys after verification with an app-scoped Fly token stored as FLY_API_TOKEN in GitHub Actions. Documentation-only commits skip deployment. Replace the token before expiry. For rollback, select the last tested image from Fly releases and redeploy that image. Check the revision and the studio with an empty browser profile.

## Multiple views

The active view occupies the existing project fields. `views.ts` inserts it at `activeView` for display and swaps complete histories, drafts, saved builds and protected areas on navigation. A missing list of other views means a single image. The garage uses IndexedDB. Export strips working drafts.

`SyncViews.tsx` replays saved settings on each selected prepared background or original sequentially. Background, variant and sync jobs share the main stage for progress and cancellation. A local mask is computed independently for every angle. A successful response commits a linked version before the next request. Reopening a linked look can reuse the previous output. Provider image capacity determines whether the source render accompanies the settings.

`viewVideo.ts` samples frames with the browser video decoder and exports a canvas stream with MediaRecorder. The optional 3D study intersects side and front silhouette projections locally. It cannot infer accurate dimensions or recover hidden surfaces.
