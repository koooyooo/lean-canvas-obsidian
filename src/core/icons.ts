import type { SlotKey, SubKey } from "./types";

/**
 * Small doodles for the doodle skin, one per box and sub-area, drawn on a 24 x 24 grid.
 * `ink` parts are outlined in the skin's ink; `fill` parts are filled with its accent; `pen` parts are accent strokes.
 */
interface Doodle {
  ink: string[];
  fill?: string[];
  pen?: string[];
  dots?: [number, number, number][];
}

const DOODLES: Record<SlotKey | SubKey, Doodle> = {
  // A storm cloud with a bolt.
  problem: {
    ink: ["M6.5 14.5h10a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.7 1.3 3 3 0 0 0-.7 5.7z"],
    fill: ["M12.6 13.2l-2.7 4.3h2.5l-1.4 4.2 4.4-5.7h-2.6l1.4-2.8z"],
  },
  // A light bulb.
  solution: {
    fill: ["M9.2 16.4c-.2-2.3-3.2-3.6-3.2-7.3a6 6 0 0 1 12 0c0 3.7-3 5-3.2 7.3z"],
    ink: ["M9.6 19h4.8", "M10.6 21.6h2.8", "M12 16.2v-4.4l-1.6-1.6M12 11.8l1.6-1.6"],
  },
  // A gauge with its needle up.
  key_metrics: {
    ink: ["M3.8 17.5a8.2 8.2 0 1 1 16.4 0", "M6 11.4l1.2 1M12 7.4v1.6M18 11.4l-1.2 1", "M3.4 20h17.2"],
    pen: ["M12 17.4l4.2-5.2"],
    dots: [[12, 17.4, 1.5]],
  },
  // A cut gem.
  unique_value_proposition: {
    fill: ["M7.2 4.6h9.6l3.6 4.6L12 20.6 3.6 9.2z"],
    ink: ["M3.8 9.2h16.4", "M9.4 4.8L12 9.2l2.6-4.4", "M8.4 9.4L12 20.2l3.6-10.8"],
  },
  // A shield with a check.
  unfair_advantage: {
    ink: ["M12 3.4l7.2 2.6v5.4c0 4.6-3 8-7.2 9.8-4.2-1.8-7.2-5.2-7.2-9.8V6z"],
    pen: ["M8.6 12.2l2.4 2.4 4.4-4.8"],
  },
  // A megaphone calling out.
  channels: {
    ink: ["M3.8 9.8v4.4h3.4l7.8 4.4V5.4L7.2 9.8z", "M7.4 14.4l1.2 4.8h2.2l-.8-4"],
    pen: ["M17.6 9.6c1 .9 1 4 0 4.8", "M19.8 7.4c2.2 2 2.2 7.2 0 9.2"],
  },
  // Two people, the nearer one in color.
  customer_segments: {
    ink: ["M16.6 9.6a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8z", "M15.8 12.2c2.8-.4 5 1.8 5 5.2h-2.6"],
    fill: ["M10 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M3.8 19.8c0-3.6 2.8-6.2 6.2-6.2s6.2 2.6 6.2 6.2z"],
  },
  // A wallet.
  cost_structure: {
    ink: ["M4 7.6a2 2 0 0 1 2-2h10.4", "M4 7.6v10a1.6 1.6 0 0 0 1.6 1.6h13a1.6 1.6 0 0 0 1.6-1.6v-8a1.6 1.6 0 0 0-1.6-1.6H5.6A1.6 1.6 0 0 1 4 7.6z"],
    fill: ["M15.8 11.8h4.4v3.6h-4.4a1.8 1.8 0 0 1 0-3.6z"],
  },
  // A coin and a rising arrow.
  revenue_streams: {
    fill: ["M9 19.8a5.6 5.6 0 1 0 0-11.2 5.6 5.6 0 0 0 0 11.2z"],
    ink: ["M9 16.8a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z", "M17.6 19.6V5.4", "M14.6 8.4l3-3.2 3 3.2"],
  },
  // Two arrows trading places.
  existing_alternatives: {
    ink: ["M4 8.4h14.2", "M15.2 5.4l3 3-3 3"],
    pen: ["M20 15.6H5.8", "M8.8 12.6l-3 3 3 3"],
  },
  // A speech bubble saying "is like".
  high_level_concept: {
    ink: ["M5 5.4h14a1.6 1.6 0 0 1 1.6 1.6v8a1.6 1.6 0 0 1-1.6 1.6h-7.4L7 20.2v-3.6H5A1.6 1.6 0 0 1 3.4 15V7A1.6 1.6 0 0 1 5 5.4z"],
    pen: ["M8 9.6c1.3-1 2.7 1 4 0s2.7-1 4 0", "M8 12.8c1.3-1 2.7 1 4 0s2.7-1 4 0"],
  },
  // A flag planted first.
  early_adopters: {
    fill: ["M6.2 4.6c3-1.6 5.2 1.4 8.6 0 1.8-.7 3.2-.4 3.2-.4v8s-1.2.9-3.4 1c-3.4.3-5.2-2.4-8.4-.6z"],
    ink: ["M6.2 21V3.4", "M3.6 21h5.2"],
  },
};

/**
 * The doodle's shapes in a 24 x 24 box, each line drawn twice, the second pass a hair off and faint,
 * so it reads as drawn by hand without wobbling enough to blur at small sizes.
 */
export function doodleShapes(key: SlotKey | SubKey, ink: string, accent: string): string {
  const d = DOODLES[key];
  const line = `fill="none" stroke-linecap="round" stroke-linejoin="round"`;
  const pass = (shift: boolean) => {
    const at = shift ? ` transform="translate(0.45 0.35)" opacity="0.35"` : "";
    return [
      ...(d.fill ?? []).map((p) => (shift ? "" : `<path d="${p}" fill="${accent}"/>`)),
      ...(d.fill ?? []).map((p) => `<path d="${p}" ${line} stroke="${ink}" stroke-width="1.4"${at}/>`),
      ...d.ink.map((p) => `<path d="${p}" ${line} stroke="${ink}" stroke-width="1.6"${at}/>`),
      ...(d.pen ?? []).map((p) => `<path d="${p}" ${line} stroke="${accent}" stroke-width="2"${at}/>`),
      ...(d.dots ?? []).map(([cx, cy, r]) => (shift ? "" : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${ink}"/>`)),
    ].join("");
  };
  return pass(false) + pass(true);
}

/** The doodle as an inline <svg> for the HTML view. */
export function doodleHtml(key: SlotKey | SubKey, ink: string, accent: string, size: number): string {
  return `<svg class="lc-doodle" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24">${doodleShapes(key, ink, accent)}</svg>`;
}

/** The doodle placed at (x, y) in an exported SVG. */
export function doodleSvg(key: SlotKey | SubKey, ink: string, accent: string, x: number, y: number, size: number): string {
  return `<g transform="translate(${x} ${y}) scale(${size / 24})">${doodleShapes(key, ink, accent)}</g>`;
}
