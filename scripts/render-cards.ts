// Dev helper: renders sample cards to PNG files so the design can be checked
// by eye, using the exact same SVG + resvg pipeline the Worker runs.
//   npx tsx scripts/render-cards.ts <out-dir>
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { cardSvg, type CardInput } from "../src/card-svg.ts";
import { INTER_400, INTER_700 } from "../src/fonts.gen.ts";

const out = process.argv[2] ?? ".";
mkdirSync(out, { recursive: true });
await initWasm(readFileSync(new URL("../node_modules/@resvg/resvg-wasm/index_bg.wasm", import.meta.url)));
const fonts = [Buffer.from(INTER_400, "base64"), Buffer.from(INTER_700, "base64")];

const samples: [string, CardInput][] = [
  ["short", { title: "Social images at the edge", body: "One POST request, one PNG back. No browser, no image service, no servers." }],
  [
    "long",
    {
      title: "Render shareable PNG cards entirely inside a Cloudflare Worker",
      body: "The card is laid out as SVG with embedded fonts and rasterised by resvg compiled to WebAssembly. Cold start to PNG in well under a second, from any of 300+ edge locations.",
    },
  ],
  ["themed", { title: "Bring your own colours", body: "Pass a theme object with background, ink and accent to restyle the card per request.", theme: { background: "#3b1f4e", accent: "#5eead4" } }],
];

for (const [name, input] of samples) {
  const png = new Resvg(cardSvg(input), { font: { fontBuffers: fonts, loadSystemFonts: false, defaultFontFamily: "Inter" } }).render().asPng();
  writeFileSync(`${out}/card-${name}.png`, png);
}
console.log("done");
