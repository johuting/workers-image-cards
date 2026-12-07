import { cardPng } from "./card";
import type { CardInput, Theme } from "./card-svg";

// POST /card {title, body, theme?} -> image/png

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

export function parseInput(payload: unknown): CardInput | string {
  if (typeof payload !== "object" || payload === null) return "Body must be a JSON object";
  const p = payload as Record<string, unknown>;
  if (typeof p.title !== "string" || !p.title.trim()) return "title must be a non-empty string";
  if (p.body !== undefined && typeof p.body !== "string") return "body must be a string";
  if (p.theme !== undefined && (typeof p.theme !== "object" || p.theme === null)) return "theme must be an object";
  const theme = (p.theme ?? undefined) as Partial<Theme> | undefined;
  return { title: p.title.trim(), body: typeof p.body === "string" ? p.body.trim() : "", theme };
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/card") return json(404, { error: "Not found. POST /card" });
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { allow: "POST" } });

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return json(400, { error: "Request body must be valid JSON" });
    }
    const input = parseInput(payload);
    if (typeof input === "string") return json(400, { error: input });

    const png = await cardPng(input);
    return new Response(png, {
      headers: {
        "content-type": "image/png",
        "cache-control": "public, max-age=3600",
      },
    });
  },
} satisfies ExportedHandler;
