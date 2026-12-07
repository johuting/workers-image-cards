import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { cardSvg, type CardInput } from "./card-svg";
import { INTER_400, INTER_700 } from "./fonts.gen";

// Workers can't compile WebAssembly at run time, so resvg is imported as a
// ready-compiled WebAssembly.Module (wrangler treats .wasm imports as
// CompiledWasm). The fonts are embedded as base64 TrueType in fonts.gen.ts, so
// rendering needs no network fetch and no filesystem.

let ready: Promise<unknown> | null = null;
let fontBuffers: Uint8Array[] | null = null;

const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export async function cardPng(input: CardInput): Promise<Uint8Array> {
  ready ??= initWasm(resvgWasm);
  await ready;
  fontBuffers ??= [b64(INTER_400), b64(INTER_700)];
  return new Resvg(cardSvg(input), {
    font: { fontBuffers, loadSystemFonts: false, defaultFontFamily: "Inter" },
    fitTo: { mode: "original" },
  })
    .render()
    .asPng();
}
