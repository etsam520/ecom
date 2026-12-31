export const PRODUCT_IMAGE_LIMIT = 12;

export function isAllowedMediaUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function isHttpMediaUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function normalizeProductImages(values: unknown[], fallback?: string | null): string[] {
  const output: string[] = [];
  const source = [...values, ...(fallback ? [fallback] : [])];
  for (const value of source) {
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (!trimmed || output.includes(trimmed)) continue;
    if (!isAllowedMediaUrl(trimmed)) continue;
    output.push(trimmed);
    if (output.length >= PRODUCT_IMAGE_LIMIT) break;
  }
  return output;
}

export function parseProductVideo(value: string | null | undefined): ProductVideo | null {
  const raw = (value ?? "").trim();
  if (!isHttpMediaUrl(raw)) return null;
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  const segments = parsed.pathname.split("/").filter(Boolean);

  if (host === "youtu.be" || host === "youtube.com" || host === "youtube-nocookie.com") {
    let id = "";
    if (host === "youtu.be") {
      id = segments[0] ?? "";
    } else if (parsed.pathname === "/watch") {
      id = parsed.searchParams.get("v") ?? "";
    } else if (["shorts", "embed", "live", "v"].includes(segments[0] ?? "")) {
      id = segments[1] ?? "";
    }
    if (/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      return {
        kind: "embed",
        provider: "youtube",
        providerLabel: "YouTube",
        embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`,
        watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`,
      };
    }
  }

  if (host === "vimeo.com" || host.endsWith(".vimeo.com")) {
    const id = [...segments].reverse().find((segment) => /^\d+$/.test(segment));
    if (id) {
      return {
        kind: "embed",
        provider: "vimeo",
        providerLabel: "Vimeo",
        embedUrl: `https://player.vimeo.com/video/${id}`,
        watchUrl: `https://vimeo.com/${id}`,
      };
    }
  }

  if (/\.(mp4|m4v|webm|ogv|ogg|mov)$/i.test(parsed.pathname)) {
    return { kind: "file", url: parsed.href };
  }

  return {
    kind: "external",
    url: parsed.href,
    label: host || "external site",
  };
}

export type ProductVideo =
  | {
      kind: "embed";
      provider: "youtube" | "vimeo";
      providerLabel: string;
      embedUrl: string;
      watchUrl: string;
    }
  | { kind: "file"; url: string }
  | { kind: "external"; url: string; label: string };
