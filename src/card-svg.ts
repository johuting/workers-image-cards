// Pure SVG layout for shareable image cards. No DOM, no canvas, no headless
// browser: the card is laid out as an SVG string, and card.ts rasterises it to
// PNG with resvg-wasm. Everything in this file is a pure function, so it can be
// unit-tested without touching WebAssembly.

export interface Theme {
  /** Base colour the background gradient is derived from. */
  background: string;
  /** Text colour. */
  ink: string;
  /** Colour of the accent bar and footer line. */
  accent: string;
}

export interface CardInput {
  /** The headline, up to ~120 characters. */
  title: string;
  /** Supporting text under the headline, up to ~400 characters. */
  body: string;
  /** Optional colour overrides; invalid values fall back to the default theme. */
  theme?: Partial<Theme>;
}

// 1200x630 is the standard Open Graph size, so the output drops straight into
// link previews on most platforms.
export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

export const DEFAULT_THEME: Theme = {
  background: "#24435f",
  ink: "#f8fafc",
  accent: "#f2b14e",
};

const HEX = /^#[0-9a-f]{6}$/i;

export function resolveTheme(overrides?: Partial<Theme>): Theme {
  const pick = (value: string | undefined, fallback: string) => (value && HEX.test(value) ? value : fallback);
  return {
    background: pick(overrides?.background, DEFAULT_THEME.background),
    ink: pick(overrides?.ink, DEFAULT_THEME.ink),
    accent: pick(overrides?.accent, DEFAULT_THEME.accent),
  };
}

export const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Inter's average advance is about 0.51 em (0.56 for bold). A rough estimate,
// but good enough to wrap lines safely inside wide margins without measuring
// real glyphs.
const charWidth = (size: number, bold: boolean) => size * (bold ? 0.56 : 0.51);

/** Greedy word wrap with an ellipsis when the text exceeds maxLines. */
export function wrap(text: string, size: number, maxWidth: number, bold: boolean, maxLines: number): string[] {
  const perLine = Math.max(8, Math.floor(maxWidth / charWidth(size, bold)));
  const lines: string[] = [];
  let line = "";
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (next.length <= perLine) line = next;
    else {
      if (line) lines.push(line);
      line = word.length > perLine ? `${word.slice(0, perLine - 1)}…` : word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1]!.replace(/[\s.,;:]*$/, "").slice(0, perLine - 1)}…`;
    return kept;
  }
  return lines;
}

const textBlock = (lines: string[], x: number, y: number, size: number, bold: boolean, fill: string, lineHeight = 1.22) =>
  `<text x="${x}" y="${y}" font-family="Inter" font-size="${size}" font-weight="${bold ? 700 : 400}" fill="${fill}">${lines
    .map((l, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : Math.round(size * lineHeight)}">${xml(l)}</tspan>`)
    .join("")}</text>`;

/** Darken or lighten a hex colour by a multiplier; used for the gradient. */
function shade(hex: string, amount: number): string {
  const n = parseInt((HEX.test(hex) ? hex : DEFAULT_THEME.background).slice(1), 16);
  const ch = (shift: number) => Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * amount)));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

export function cardSvg(input: CardInput): string {
  const theme = resolveTheme(input.theme);
  const pad = 80;
  const inner = CARD_WIDTH - pad * 2;
  const parts: string[] = [];

  // Accent bar above the title.
  parts.push(`<rect x="${pad}" y="${pad}" width="96" height="8" rx="4" fill="${theme.accent}"/>`);

  const title = input.title.slice(0, 160);
  const titleSize = title.length > 90 ? 52 : title.length > 50 ? 60 : 72;
  const titleLines = wrap(title, titleSize, inner, true, 3);
  const bodySize = 32;
  const bodyLines = wrap(input.body.slice(0, 500), bodySize, inner, false, 5);

  // Centre the title+body block in the space between the accent bar and the
  // footer line, so short and long cards both look balanced.
  const titleH = titleLines.length * titleSize * 1.22;
  const bodyGap = bodyLines.length ? 44 : 0;
  const bodyH = bodyLines.length * bodySize * 1.4;
  const top = pad + 8;
  const bottom = CARD_HEIGHT - pad;
  const blockTop = Math.max(top + 48, (top + bottom - (titleH + bodyGap + bodyH)) / 2);

  parts.push(textBlock(titleLines, pad, Math.round(blockTop + titleSize * 0.85), titleSize, true, theme.ink));
  if (bodyLines.length) {
    parts.push(textBlock(bodyLines, pad, Math.round(blockTop + titleH + bodyGap + bodySize * 0.85), bodySize, false, theme.ink, 1.4));
  }

  // Thin footer rule, purely decorative.
  parts.push(`<rect x="${pad}" y="${CARD_HEIGHT - 56}" width="${inner}" height="3" rx="1.5" fill="${theme.accent}" opacity="0.5"/>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD_WIDTH}" height="${CARD_HEIGHT}" viewBox="0 0 ${CARD_WIDTH} ${CARD_HEIGHT}">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(theme.background, 0.85)}"/><stop offset="1" stop-color="${shade(theme.background, 0.35)}"/></linearGradient></defs>
<rect width="${CARD_WIDTH}" height="${CARD_HEIGHT}" fill="url(#bg)"/>
${parts.join("\n")}
</svg>`;
}
