# workers-image-cards

Social images at the edge, with zero servers.

POST a title and a few lines of text, get back a finished 1200x630 PNG — rendered entirely inside a Cloudflare Worker. There is no headless browser, no image service, no origin server and no filesystem: the card is laid out as an SVG string, the fonts travel inside the bundle, and [resvg](https://github.com/RazrFalcon/resvg) compiled to WebAssembly rasterises it to PNG in milliseconds, from whichever edge location is closest to the request.

Use it for Open Graph images, link previews, quote cards, or any "turn this text into a shareable picture" job that normally drags in Puppeteer or a paid screenshot API.

## How it works

1. `src/card-svg.ts` lays the card out as plain SVG — pure string-building functions (word wrap, XML escaping, a background gradient, a theme). No DOM, fully unit-testable.
2. `src/card.ts` feeds that SVG to `@resvg/resvg-wasm`. Workers cannot compile WebAssembly at run time, so the `.wasm` file is imported as a ready-compiled module (wrangler handles `.wasm` imports natively).
3. `src/fonts.gen.ts` carries the Inter font (SIL Open Font License 1.1) as base64 TrueType, so text renders identically everywhere with no network fetch.

### How the fonts are embedded

`@fontsource/inter` ships WOFF files, which resvg cannot read — but WOFF is just TrueType with each table zlib-compressed. `scripts/gen-fonts.mjs` unpacks the WOFF tables with `node:zlib`, rebuilds the TTF header, and writes the result as base64 constants into `src/fonts.gen.ts`. That file is committed, so cloning the repo is enough; rerun `npm run fonts` only after updating `@fontsource/inter`.

## Setup

```sh
npm install
npm test            # vitest over the pure SVG layout logic
npm run typecheck   # tsc --noEmit
npm run dev         # wrangler dev on http://localhost:8787
```

To deploy, edit `wrangler.jsonc` (name, optionally `account_id`) and run `npm run deploy`.

To eyeball the design locally without a Worker, `npm run render -- out-dir` writes sample PNGs using the exact pipeline the Worker runs.

## API

`POST /card` with a JSON body:

| field | type | notes |
|---|---|---|
| `title` | string, required | the headline |
| `body` | string | supporting text under the headline |
| `theme` | object | optional `background`, `ink`, `accent` as `#rrggbb` |

Returns `image/png`.

```sh
curl -s https://workers-image-cards.YOUR_SUBDOMAIN.workers.dev/card \
  -H 'content-type: application/json' \
  -d '{"title":"Social images at the edge","body":"One POST request, one PNG back. No browser, no servers.","theme":{"background":"#24435f","accent":"#f2b14e"}}' \
  -o card.png
```

---

MIT. Built by Marvellous Ojo · ToksCore Labs.
