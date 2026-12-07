import { describe, expect, it } from "vitest";
import { CARD_HEIGHT, CARD_WIDTH, cardSvg, DEFAULT_THEME, resolveTheme, wrap } from "../src/card-svg.ts";

describe("wrap", () => {
  it("wraps long text into multiple lines and keeps every word", () => {
    const text = "render shareable png image cards entirely inside a cloudflare worker";
    const lines = wrap(text, 32, 400, false, 10);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(" ")).toBe(text);
  });

  it("truncates with an ellipsis when text exceeds maxLines", () => {
    const lines = wrap("one two three four five six seven eight nine ten", 40, 200, true, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toMatch(/…$/);
  });
});

describe("resolveTheme", () => {
  it("falls back to the default theme for missing or invalid colours", () => {
    expect(resolveTheme()).toEqual(DEFAULT_THEME);
    expect(resolveTheme({ background: "not-a-colour", accent: "#12345" })).toEqual(DEFAULT_THEME);
  });

  it("applies valid overrides", () => {
    const theme = resolveTheme({ accent: "#ABCDEF" });
    expect(theme.accent).toBe("#ABCDEF");
    expect(theme.background).toBe(DEFAULT_THEME.background);
  });
});

describe("cardSvg", () => {
  it("produces an SVG at the Open Graph size containing the title and body", () => {
    const svg = cardSvg({ title: "Hello world", body: "A card from the edge" });
    expect(svg).toContain(`width="${CARD_WIDTH}" height="${CARD_HEIGHT}"`);
    expect(svg).toContain("Hello world");
    expect(svg).toContain("A card from the edge");
  });

  it("escapes XML special characters in user text", () => {
    const svg = cardSvg({ title: `<script>&"fish"`, body: "" });
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;&amp;&quot;fish&quot;");
  });

  it("uses theme colours in the output", () => {
    const svg = cardSvg({ title: "Themed", body: "x", theme: { accent: "#ff0000" } });
    expect(svg).toContain("#ff0000");
    expect(svg).not.toContain(DEFAULT_THEME.accent);
  });
});
