# Parts & budget

## Online stores

**Catalog → Online stores** uses the [public WooCommerce Store API](https://developer.woocommerce.com/docs/apis/store-api/resources-endpoints/products/). The relay queries one store per search with a term and page number. It accepts only configured product and media origins. [DK Performance](https://dkperformance.co.uk/), [ROTA](https://www.rotawheels.com/) and [3SDM](https://www.3sdm.co.uk/) supply wheel listings. [XUK](https://www.xukltd.com/) supplies styling parts. [Covering.fr](https://www.covering.fr/) supplies films. These independent sellers may change or restrict their feeds.

Results include only available metadata. Price and stock are snapshots. Variable products may show a starting price for a different length or finish. Check the linked product page. Online listings do not assert vehicle compatibility. Check image rights before uploading or sharing a photo. Choosing a product loads its reference if available. Adding it to a build or shopping list retains a local copy. No store account, AI generation or partnership is involved.

To extend the list, add a fixed store and optional category to [stores.mjs](../apps/server/stores.mjs), update the selector in [OnlineParts.tsx](../apps/web/src/OnlineParts.tsx), and add tests for the source and its images. Avoid accepting arbitrary URLs or following redirects.

## Pilot sources

The catalog is independent. Product names and images belong to the respective brands. No endorsement is implied. The repository includes metadata and approximate swatches. The catalog loads manufacturer photos through the relay as products approach the viewport. The browser keeps these results in memory for the session. Photos added to the draft or shopping list are saved locally. Check usage rights before publishing third-party content.

The 65 entries include 13 OZ Racing wheels, 8 [Enkei wheels](https://enkei.com/shop/wheels/racing/rpf1/), 24 [ORACAL 970RA films](https://www.orafol.com/en/australia/products/oracal-970ra-premium-wrapping-cast), 18 3M films and 2 Maxton splitters. Use the vehicle search shortcut to query a store by make and model. Results still require a fitment check.

- The OZ Racing pages for [Ultraleggera](https://www.ozracing.com/alloy-wheels/oz-racing/sport/ultraleggera), [Superturismo WRC](https://www.ozracing.com/alloy-wheels/oz-racing/sport/superturismo-wrc), [Superturismo GT](https://www.ozracing.com/alloy-wheels/oz-racing/sport/superturismo-gt) and [Superturismo LM](https://www.ozracing.com/alloy-wheels/oz-racing/sport/superturismo-lm) list model-level diameters. Availability varies by finish. The default quantity is four wheels. Enter a price per wheel.
- The [3M 2080 color chart](https://multimedia.3m.com/mws/media/1724492O/3m-wrap-film-series-2080-colour-swatch-poster.pdf) supplies finish names and references. RGB values are illustrative. Obtain a physical sample and enter a quote for the required material.
- Maxton Design lists [VW-GO-8-GTI-FD1G](https://maxtondesign.com/products/front-splitter-compatible-with-volkswagen-golf-gti-gte-gtd-r-line-mk8) and [VW-GO-8F-GTI-FD2G](https://maxtondesign.com/products/front-splitter-v-2-compatible-with-volkswagen-golf-gti-gte-r-line-mk8-facelift). The pilot records €199 per splitter from the public product pages checked on 2026-12-18. This is a snapshot, not an offer. Import the original URL to read current default metadata, when available. Check stock, tax, shipping and installation independently.

## Matching

Confirm the make, model, generation, trim and year in Vehicle. A confirmed profile is stored in this project. A model suggestion is never saved automatically. Recognition is a separate request using the listed vision model. OpenRouter receives requests directly. The host relays OpenAI, Gemini and Claude requests. Manual entry works without a key.

Only the two documented Maxton applications can display a manufacturer listing. Use Volkswagen or VW, Golf and the exact trim. The 2019–2024 Mk8 entry covers GTI, GTE, GTD and R-Line. The 2024+ Mk8 Facelift entry covers GTI, GTE and R-Line. A generic Mk8 in the overlap year remains unverified until the phase is specified. Other products remain unverified. Check the actual vehicle and exact part number before ordering. An AI rendering does not establish physical clearance, road legality or safe installation.

## Local catalog packs

Under **Parts & budget → Import → Community catalogs**, download the example or load a UTF-8 JSON file up to 500,000 bytes. A browser can hold up to 200 pack products. Reimporting an ID replaces its catalog record. Existing shopping list entries retain the saved details. The built-in IDs are reserved. Unloading the catalog removes its records from this browser, leaving projects intact.

```json
{
  "format": "opencarmods.parts.v1",
  "products": [
    {
      "id": "example-rim",
      "brand": "Example",
      "name": "Touring",
      "sku": "EX-18",
      "target": 1,
      "finish": "Satin",
      "sizes": [17, 18],
      "quantity": 4,
      "currency": "EUR"
    }
  ]
}
```

Include id, brand, name and target. Optional fields include an HTTPS url, unit price, currency, quantity, sku, finish, sizes, diameter and a six-digit hex color. Omit unknown prices. The schema in [parts.mjs](../packages/core/parts.mjs) validates the records. The target codes follow the order of the location selector, starting at 0 for automatic, then wheels, front bumper, rear bumper, spoiler, side skirts, diffuser, headlights, tail lights, mirrors, hood, grille, exhaust and wrap. Packs cannot supply remote image requests, executable code or verified fitment rules.

## Extending connectors

Add an explicit product route and media prefix in [product.mjs](../apps/server/product.mjs). Construct fresh HTTPS requests to fixed origins. Do not copy query strings, cookies, credentials or arbitrary redirect targets. Limit response size and type. Handle missing fields and blocked images without inventing a price. Add fixture tests to [catalog.test.mjs](../tests/catalog.test.mjs), update the supported origins in the web client and document the source. Never commit third-party photos or private API keys.
