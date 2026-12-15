export const SLOT_KEYS = [
  "problem",
  "solution",
  "key_metrics",
  "unique_value_proposition",
  "unfair_advantage",
  "channels",
  "customer_segments",
  "cost_structure",
  "revenue_streams",
] as const;

export type SlotKey = (typeof SLOT_KEYS)[number];

export const STATUSES = ["unverified", "testing", "validated", "invalidated"] as const;
export type Status = (typeof STATUSES)[number];

export const SKIN_NAMES = ["note", "worksheet", "cards", "mint", "editorial", "pastel", "comic", "sketch", "form", "doodle"] as const;
export type SkinName = (typeof SKIN_NAMES)[number];

/** auto: the skin's own corners / round, square: override them (box skins only, not editorial or sketch). */
export const CORNER_NAMES = ["auto", "round", "square"] as const;
export type CornerName = (typeof CORNER_NAMES)[number];

export const MODE_NAMES = ["auto", "light", "dark"] as const;
export type ModeName = (typeof MODE_NAMES)[number];

export interface Diagnostic {
  severity: "error" | "warning";
  message: string;
  line?: number;
}

export interface CanvasItem {
  text: string;
  status?: Status;
  risk?: string;
}

/** The sub-areas a printed Lean Canvas sets apart at the bottom of three boxes. */
export const SUB_KEYS = ["existing_alternatives", "high_level_concept", "early_adopters"] as const;
export type SubKey = (typeof SUB_KEYS)[number];

/** Which box holds each sub-area. */
export const SUB_SLOT: Record<SubKey, SlotKey> = {
  existing_alternatives: "problem",
  high_level_concept: "unique_value_proposition",
  early_adopters: "customer_segments",
};

export interface SubSection {
  key: SubKey;
  items: CanvasItem[];
}

export interface SlotContent {
  items: CanvasItem[];
  sub?: SubSection;
}

export interface LeanCanvasDoc {
  title?: string;
  version?: string;
  date?: string;
  skin?: SkinName;
  mode?: ModeName;
  /** Corner shape written in the block; undefined means "use the plugin default". */
  corner?: CornerName;
  /** Color for risky items, written as `risk_color:`; undefined means the default warning color. */
  riskColor?: string;
  sourceKind: "native" | "skill";
  slots: Record<SlotKey, SlotContent>;
}

export interface ParseResult {
  doc?: LeanCanvasDoc;
  diagnostics: Diagnostic[];
}

export interface SlotBox {
  key: SlotKey;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CanvasLayout {
  width: number;
  height: number;
  titleH: number;
  boxes: SlotBox[];
}

export interface Theme {
  background: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  fontFamily: string;
}

export type MeasureText = (text: string, font: string) => number;
