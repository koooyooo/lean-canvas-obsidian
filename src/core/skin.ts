import { SKIN_NAMES, type CornerName, type ModeName, type SkinName, type SlotKey, type Theme } from "./types";

/** Handwriting faces for the sketch skin's title, labels and tape; item text keeps the theme font. */
export const HAND_FONT =
  "Noteworthy, 'Bradley Hand', 'Chalkboard SE', 'Segoe Print', 'Comic Sans MS', 'Klee', 'Hiragino Maru Gothic ProN', cursive";

/** The pen the form skin fills its fields and items in: a wide hand, so short entries do not look cramped. */
export const PEN_FONT = "'Chalkboard SE', 'Segoe Print', 'Comic Sans MS', 'Hiragino Maru Gothic ProN', cursive";

/** A wide bold face for the form skin's printed "Lean Canvas" heading; falls back to the theme font. */
export function formHeadingFont(themeFont: string): string {
  return `Verdana, ${themeFont}`;
}

export const LIGHT_THEME: Theme = {
  background: "#ffffff",
  text: "#1f2328",
  muted: "#5c6370",
  border: "#c9ccd1",
  accent: "#7c5cff",
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Hiragino Sans', 'Noto Sans JP', 'Segoe UI', sans-serif",
};

export const DARK_THEME: Theme = {
  background: "#1e1e1e",
  text: "#e6e6e6",
  muted: "#b3b3b8",
  border: "#3f3f46",
  accent: "#a68cff",
  fontFamily: LIGHT_THEME.fontFamily,
};

/** How a slot names itself: `rule` caps with a short underline, `caps` heavy caps, `plain` sentence case,
 * `index` the canonical Lean Canvas number before caps,
 * `badge` a bold name with the number in a circle at the right and a hint line below. */
export type LabelTreatment = "rule" | "caps" | "plain" | "index" | "badge";
/** `single` draws one frame and hairline dividers; `cards` lays slots apart on a board. */
export type FrameTreatment = "single" | "cards";

export interface SkinLook {
  pad: number;
  headerH: number;
  lineH: number;
  titleH: number;
  bodySize: number;
  labelSize: number;
  labelWeight: number;
  titleSize: number;
  titleWeight: number;
  gridPad: number;
  gap: number;
  radius: number;
  slotRadius: number;
  lineWidth: number;
  frameWidth: number;
  titleRule: number;
  label: LabelTreatment;
  frame: FrameTreatment;
  /** A colored rule across the top of each slot, in px; 0 for none. */
  topRule: number;
  /** A soft drop shadow under each card. */
  shadow: boolean;
  /** A one-line prompt under each label. */
  hint: boolean;
  /** Width of each card's outline. */
  strokeWidth: number;
  /** An oversized comic panel number in the bottom-right corner. */
  mark: boolean;
  /** Hand-drawn: wobbly pen outlines, handwritten labels and tape that groups the boxes. */
  hand: boolean;
  /** Items written by hand in pen, on a printed form. */
  pen: boolean;
  /** A small dot before each label in the color of the box's group (product, value, market, economics). */
  dot: boolean;
  /** A printed header with fields to fill in (project, date, iteration), shown even when empty. */
  fields: boolean;
  /** A small hand-drawn doodle at the right of each label and sub-area label. */
  doodle: boolean;
}

export interface SlotPaint {
  fill: string;
  headerText: string;
  body?: string;
  muted?: string;
  accent?: string;
  /** Card outline; none when absent. */
  stroke?: string;
  /** Top rule color, when the look draws one. */
  rule?: string;
  /** Halftone dot color, for a screentone over the fill. */
  tone?: string;
  /** Color of the oversized panel number, when the look draws one. */
  mark?: string;
  /** Tape fill and text, for the hand-drawn look. */
  tape?: string;
  tapeText?: string;
  /** Number badge fill and text, when the label is a badge. */
  badge?: string;
  badgeText?: string;
  /** Group dot before the label, when the look draws one. */
  dot?: string;
  /** Accent color of the doodle by the label; its lines take the header color. */
  doodle?: string;
}

export interface SkinSurface {
  background: string;
  border: string;
  titleText: string;
  titleMeta: string;
}

const BASE: SkinLook = {
  pad: 14,
  headerH: 34,
  lineH: 20,
  titleH: 40,
  bodySize: 13,
  labelSize: 10,
  labelWeight: 650,
  titleSize: 15,
  titleWeight: 600,
  gridPad: 0,
  gap: 0,
  radius: 6,
  slotRadius: 0,
  lineWidth: 1,
  frameWidth: 1,
  titleRule: 1,
  label: "rule",
  frame: "single",
  topRule: 0,
  shadow: false,
  hint: false,
  strokeWidth: 1,
  mark: false,
  hand: false,
  pen: false,
  dot: false,
  fields: false,
  doodle: false,
};

const CARDS: SkinLook = {
  ...BASE,
  headerH: 32,
  titleH: 48,
  labelSize: 12,
  titleSize: 17,
  titleWeight: 650,
  gridPad: 12,
  gap: 10,
  radius: 16,
  slotRadius: 12,
  lineWidth: 0,
  frameWidth: 0,
  titleRule: 0,
  label: "plain",
  frame: "cards",
};

const LOOKS: Record<SkinName, SkinLook> = {
  form: {
    ...BASE,
    headerH: 44,
    lineH: 21,
    titleH: 58,
    bodySize: 14,
    labelSize: 13,
    labelWeight: 700,
    titleSize: 22,
    titleWeight: 800,
    gridPad: 10,
    gap: 6,
    radius: 0,
    slotRadius: 0,
    lineWidth: 0,
    frameWidth: 2,
    titleRule: 0,
    label: "plain",
    frame: "cards",
    strokeWidth: 1.2,
    hint: true,
    pen: true,
    fields: true,
  },
  sketch: {
    ...BASE,
    headerH: 40,
    titleH: 58,
    labelSize: 15,
    labelWeight: 400,
    titleSize: 26,
    titleWeight: 400,
    gridPad: 18,
    gap: 12,
    radius: 0,
    slotRadius: 0,
    lineWidth: 0,
    frameWidth: 0,
    titleRule: 0,
    label: "plain",
    frame: "cards",
    strokeWidth: 1.6,
    hand: true,
  },
  note: BASE,
  doodle: {
    ...BASE,
    headerH: 40,
    lineH: 20,
    titleH: 50,
    labelSize: 14,
    labelWeight: 700,
    titleSize: 20,
    titleWeight: 750,
    radius: 0,
    frameWidth: 1.5,
    titleRule: 1.5,
    label: "plain",
    doodle: true,
  },
  worksheet: {
    ...BASE,
    headerH: 46,
    titleH: 46,
    labelSize: 13,
    labelWeight: 700,
    titleSize: 17,
    titleWeight: 700,
    radius: 8,
    lineWidth: 1,
    frameWidth: 1.5,
    titleRule: 1.5,
    label: "badge",
    hint: true,
  },
  cards: { ...CARDS, radius: 18, slotRadius: 14, labelSize: 12.5, shadow: true, dot: true },
  mint: { ...CARDS, radius: 18, slotRadius: 14, labelSize: 12.5, labelWeight: 700, shadow: true },
  editorial: {
    ...CARDS,
    pad: 2,
    headerH: 36,
    lineH: 21,
    titleH: 56,
    labelSize: 10.5,
    labelWeight: 700,
    titleSize: 22,
    titleWeight: 750,
    gridPad: 16,
    gap: 14,
    radius: 0,
    slotRadius: 0,
    label: "index",
    topRule: 2,
  },
  pastel: { ...CARDS, headerH: 32, labelSize: 13, labelWeight: 700, radius: 18, slotRadius: 14 },
  comic: {
    ...CARDS,
    headerH: 46,
    titleH: 54,
    labelSize: 12.5,
    labelWeight: 800,
    titleSize: 22,
    titleWeight: 800,
    gridPad: 14,
    gap: 9,
    radius: 0,
    slotRadius: 2,
    label: "caps",
    hint: true,
    strokeWidth: 2.5,
    mark: true,
  },
};

/** The canonical Lean Canvas fill order, used by the `index` label. */
export const SLOT_ORDER: Record<SlotKey, number> = {
  problem: 1,
  customer_segments: 2,
  unique_value_proposition: 3,
  solution: 4,
  channels: 5,
  revenue_streams: 6,
  cost_structure: 7,
  key_metrics: 8,
  unfair_advantage: 9,
};

type Tint = { fill: string; ink: string; label: string; muted: string };

/** Pastel cards: dusty blue for who and why, clay for what, mint for how, apricot for the promise. */
const PASTEL: Record<SlotKey, Tint> = {
  problem: { fill: "#dfe6f3", ink: "#26324a", label: "#3e5683", muted: "#66738c" },
  customer_segments: { fill: "#dfe6f3", ink: "#26324a", label: "#3e5683", muted: "#66738c" },
  solution: { fill: "#f4e7dc", ink: "#3f3026", label: "#8a5a3c", muted: "#85705f" },
  unfair_advantage: { fill: "#f4e7dc", ink: "#3f3026", label: "#8a5a3c", muted: "#85705f" },
  key_metrics: { fill: "#dcebe3", ink: "#243a32", label: "#3d7259", muted: "#5f776c" },
  channels: { fill: "#dcebe3", ink: "#243a32", label: "#3d7259", muted: "#5f776c" },
  unique_value_proposition: { fill: "#f8d9c8", ink: "#4a2617", label: "#a64b25", muted: "#8f6450" },
  cost_structure: { fill: "#ece8f2", ink: "#332d40", label: "#6a5a8c", muted: "#736c80" },
  revenue_streams: { fill: "#f6ecc9", ink: "#3d3418", label: "#8a6d12", muted: "#7d7457" },
};

export function skinLook(skin: SkinName, corner: CornerName = "auto"): SkinLook {
  return applyCorner(LOOKS[skin], corner);
}

/** Radii that corner: round gives: the outer frame of a one-frame skin, and the board and cards of a card skin. */
export const ROUND_RADIUS = { frame: 8, board: 14, card: 10 } as const;

/**
 * Applies corner: round / square to a skin. auto keeps the skin's own corners. Skins without boxes (editorial, whose
 * columns hang under a rule) and with hand-drawn lines (sketch) are left as they are.
 */
export function applyCorner(look: SkinLook, corner: CornerName): SkinLook {
  if (corner === "auto" || look.hand || look.topRule > 0) return look;
  const round = corner === "round";
  if (look.frame === "single") return { ...look, radius: round ? ROUND_RADIUS.frame : 0 };
  return { ...look, radius: round ? ROUND_RADIUS.board : 0, slotRadius: round ? ROUND_RADIUS.card : 0 };
}

/** The font items are written in: handwriting on the form skin, the theme font elsewhere. */
export function skinFont(skin: SkinName, theme: Theme): string {
  return LOOKS[skin].pen ? PEN_FONT : theme.fontFamily;
}

/** Navy printing and blue pen for the form skin. */
function formInk(theme: Theme) {
  const dark = isDark(theme);
  return {
    line: dark ? mixColor("#9fb4e0", theme.background, 0.75) : "#24396b",
    print: dark ? theme.text : "#14213d",
    pen: dark ? "#8fb3ff" : "#1f4fbf",
  };
}

export function skinSurface(skin: SkinName, theme: Theme): SkinSurface {
  const dark = isDark(theme);
  const plain = { titleText: theme.text, titleMeta: theme.muted };
  switch (skin) {
    case "note":
      // The theme's border is faint on most themes; lean it a little toward the text so the boxes read.
      return { background: theme.background, border: mixColor(theme.text, theme.border, NOTE_BORDER_INK), ...plain };
    case "worksheet":
      return { background: theme.background, border: mixColor(theme.text, theme.background, 0.6), ...plain };
    case "cards":
      return { background: dark ? shade(theme, -0.25) : "#f3f4f6", border: "transparent", ...plain };
    case "mint":
      return { background: dark ? shade(theme, -0.25) : "#eef6f1", border: "transparent", ...plain };
    case "pastel":
      return { background: dark ? shade(theme, -0.25) : "#fbf9f6", border: "transparent", ...plain };
    case "editorial":
    case "comic":
      return { background: theme.background, border: "transparent", ...plain };
    case "sketch":
      return { background: dark ? theme.background : "#faf7f0", border: "transparent", ...plain };
    case "form": {
      const ink = formInk(theme);
      return { background: theme.background, border: ink.line, titleText: ink.print, titleMeta: theme.muted };
    }
    case "doodle":
      // Near-black lines, as on a printed sheet.
      return { background: theme.background, border: mixColor(theme.text, theme.background, 0.8), ...plain };
  }
}

/** Which column group a box belongs to, as the sketch skin's tape groups them. */
export function slotGroup(key: SlotKey): "product" | "value" | "market" | "economics" {
  if (key === "problem" || key === "solution" || key === "key_metrics") return "product";
  if (key === "unique_value_proposition") return "value";
  if (key === "cost_structure" || key === "revenue_streams") return "economics";
  return "market";
}

/** The cards skin's group dots: [light, dark]. Sky for product, indigo for value, emerald for market, amber for money. */
const CARD_DOTS = {
  product: ["#0ea5e9", "#38bdf8"],
  value: ["#6366f1", "#818cf8"],
  market: ["#10b981", "#34d399"],
  economics: ["#f59e0b", "#fbbf24"],
} as const;

/** Masking tape in a different color for each group. */
const SKETCH_TAPES = {
  product: "#cde6f5",
  value: "#fbe38e",
  market: "#d5efc9",
  economics: "#f8d3e1",
} as const;

/** The box whose paint each group's tape takes. */
export const GROUP_KEYS = {
  product: "problem",
  value: "unique_value_proposition",
  market: "customer_segments",
  economics: "revenue_streams",
} as const;

export function slotPaint(skin: SkinName, key: SlotKey, theme: Theme): SlotPaint {
  const dark = isDark(theme);
  const uvp = key === "unique_value_proposition";
  switch (skin) {
    case "note":
      return { fill: theme.background, headerText: uvp ? theme.accent : theme.muted };
    case "doodle":
      // Black ink and one blue, like a marker sketch on a printed sheet.
      return { fill: theme.background, headerText: theme.text, doodle: dark ? "#7aa7ff" : "#2563c9" };
    case "worksheet":
      return {
        fill: uvp ? shade(theme, dark ? 0.04 : -0.025) : theme.background,
        headerText: theme.text,
        badge: uvp ? theme.accent : theme.text,
        badgeText: theme.background,
      };
    case "cards": {
      const dot = CARD_DOTS[slotGroup(key)][dark ? 1 : 0];
      if (dark) {
        return {
          fill: uvp ? mixColor("#818cf8", theme.background, 0.12) : shade(theme, 0.05),
          stroke: uvp ? mixColor("#818cf8", theme.background, 0.3) : shade(theme, 0.1),
          headerText: uvp ? "#c7d2fe" : mixColor(theme.text, theme.muted, 0.5),
          accent: "#a5b4fc",
          dot,
        };
      }
      return {
        fill: uvp ? "#f5f6ff" : "#ffffff",
        stroke: uvp ? "#d9ddfb" : "#eceef2",
        headerText: uvp ? "#4338ca" : "#344054",
        body: "#1d2939",
        muted: "#98a2b3",
        accent: "#4f46e5",
        dot,
      };
    }
    case "mint": {
      // White cards on a mint board; the promise is the one solid green card.
      const tinted = key === "problem" || key === "customer_segments";
      if (dark) {
        if (uvp) return { fill: "#1f6b4a", stroke: "#2f8a61", headerText: "#d1fae5", body: "#ecfdf5", muted: "#a7d8bf", accent: "#ffffff" };
        return {
          fill: mixColor("#6fbf92", theme.background, tinted ? 0.1 : 0.05),
          stroke: mixColor("#6fbf92", theme.background, 0.18),
          headerText: "#8fdcb2",
          muted: "#8fae9b",
          accent: "#8fdcb2",
        };
      }
      if (uvp) return { fill: "#1f8a5b", stroke: "#1f8a5b", headerText: "#ffffff", body: "#ffffff", muted: "#c8eed9", accent: "#ffffff" };
      return {
        fill: tinted ? "#f6fbf8" : "#ffffff",
        stroke: "#d6ebdf",
        headerText: "#17603f",
        body: "#1d2e25",
        muted: "#6b8577",
        accent: "#1f7a4d",
      };
    }
    case "pastel": {
      const tint = PASTEL[key];
      if (dark) {
        // Lean on the label hue, not the pale fill, so the cards keep their color on a dark board.
        return {
          fill: mixColor(tint.label, theme.background, 0.2),
          stroke: mixColor(tint.label, theme.background, 0.38),
          headerText: mixColor(tint.fill, tint.label, 0.85),
          muted: mixColor(tint.fill, theme.background, 0.55),
          accent: tint.fill,
        };
      }
      return {
        fill: tint.fill,
        stroke: mixColor(tint.label, tint.fill, 0.16),
        headerText: tint.label,
        body: tint.ink,
        muted: tint.muted,
        accent: tint.label,
      };
    }
    case "editorial": {
      const red = dark ? "#ff6b6b" : "#e5383b";
      return {
        fill: theme.background,
        rule: uvp ? red : theme.text,
        headerText: uvp ? red : theme.text,
        accent: red,
      };
    }
    case "form": {
      const ink = formInk(theme);
      return {
        fill: theme.background,
        stroke: ink.line,
        headerText: ink.print,
        body: ink.pen,
        muted: theme.muted,
        accent: ink.pen,
      };
    }
    case "sketch": {
      // White paper on a warm board: green for who hurts and who buys, a highlighter for the promise.
      const tint = key === "problem" || key === "customer_segments" ? "green" : uvp ? "yellow" : "paper";
      const light = { green: "#e8f4dc", yellow: "#fff0a3", paper: "#fffdf8" }[tint];
      const label = { green: "#3f7a22", yellow: "#7a5c00", paper: "#33312c" }[tint];
      const darkLabel = { green: "#a8d68a", yellow: "#f2d56b", paper: "#e6e2d8" }[tint];
      const tape = SKETCH_TAPES[slotGroup(key)];
      return {
        fill: dark ? mixColor(light, theme.background, tint === "paper" ? 0.06 : 0.12) : light,
        stroke: dark ? mixColor(theme.text, theme.background, 0.75) : "#2a2925",
        headerText: dark ? darkLabel : label,
        muted: dark ? theme.muted : "#77736a",
        accent: dark ? "#9cc3ff" : "#2f5fb3",
        tape: dark ? mixColor(tape, theme.background, 0.42) : tape,
        tapeText: dark ? "#f5efd9" : "#3a3526",
      };
    }
    case "comic": {
      const ink = theme.text;
      return {
        fill: theme.background,
        stroke: ink,
        headerText: ink,
        muted: theme.muted,
        accent: dark ? "#ff8fa3" : "#d6336c",
        tone: uvp ? mixColor(ink, theme.background, dark ? 0.22 : 0.16) : undefined,
        mark: mixColor(dark ? "#ff8fa3" : "#d6336c", theme.background, dark ? 0.26 : 0.16),
      };
    }
  }
}

/**
 * The warning color for risky items, used unless the block sets `risk_color:`. A deep brick red on light themes,
 * so red item text still reads on white, and a soft coral on dark ones.
 */
export function riskColorFor(theme: Theme): string {
  return isDark(theme) ? "#f28b82" : "#c2362f";
}

/** The theme background moved toward white (positive) or black (negative). */
function shade(theme: Theme, amount: number): string {
  return amount >= 0
    ? mixColor("#ffffff", theme.background, amount)
    : mixColor("#000000", theme.background, -amount);
}

/** How far the note skin's lines lean from the theme's border color toward its text color. */
const NOTE_BORDER_INK = 0.15;

export function resolveTheme(mode: ModeName, env: Theme): Theme {
  if (mode === "light") return { ...LIGHT_THEME, fontFamily: env.fontFamily };
  if (mode === "dark") return { ...DARK_THEME, fontFamily: env.fontFamily };
  return env;
}

/** The skin to draw: `name` if offered, else `fallback` if offered, else note (offered in every edition). */
export function resolveSkin(name: string | undefined, fallback: SkinName, skins: readonly SkinName[] = SKIN_NAMES): SkinName {
  if (skins.includes(name as SkinName)) return name as SkinName;
  return skins.includes(fallback) ? fallback : "note";
}

export function mixColor(a: string, b: string, t: number): string {
  const ca = parseRgb(a);
  const cb = parseRgb(b);
  if (!ca || !cb) return b;
  return "#" + ca.map((v, i) => Math.round(v * t + cb[i] * (1 - t)).toString(16).padStart(2, "0")).join("");
}

function isDark(theme: Theme): boolean {
  const rgb = parseRgb(theme.background);
  if (!rgb) return false;
  return (rgb[0] * 299 + rgb[1] * 587 + rgb[2] * 114) / 1000 < 140;
}

function parseRgb(color: string): number[] | undefined {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (hex) {
    const h = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  }
  const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(color.trim());
  return m ? [m[1], m[2], m[3]].map(Number) : undefined;
}
