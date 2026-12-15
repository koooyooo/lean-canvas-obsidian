import { EDITION, skinsFor } from "./edition";
import type { SkinName } from "./types";

export type Lang = "en" | "ja";

export function toLang(locale: string | null | undefined): Lang {
  return locale?.toLowerCase().startsWith("ja") ? "ja" : "en";
}

export interface ParseMessages {
  yamlSyntax(detail: string): string;
  secondText: string;
  empty: string;
  topNotMap: string;
  unknownKey(key: string): string;
  missingBlocks: string;
  bothSchemas: string;
  slotNotList(path: string): string;
  itemNotMap(path: string): string;
  notString(path: string): string;
  badStatus(path: string, value: string): string;
  badChoice(key: "skin" | "mode" | "corner", allowed: readonly string[], value: string): string;
  badColor(key: string, value: string): string;
  tabs(moreLines: number): string;
}

const EN: ParseMessages = {
  yamlSyntax: (detail) => `YAML syntax error: ${detail}`,
  secondText: "An item has one `text:`. To add another item, start a new line with `- text:`.",
  empty: "The block is empty. Write `blocks:` with the nine Lean Canvas keys.",
  topNotMap: "The top level must be a map with `blocks:` or `canvas:`.",
  unknownKey: (key) => `Unknown key \`${key}\` is ignored.`,
  missingBlocks: "Neither `blocks:` nor `canvas:` was found.",
  bothSchemas: "Both `blocks:` and `canvas:` are present; `blocks:` is used.",
  slotNotList: (path) => `${path}: write a list of items with \`text:\`.`,
  itemNotMap: (path) => `${path}: write an item as a map with \`text:\`, or as a string.`,
  notString: (path) => `${path}: write text here.`,
  badStatus: (path, value) =>
    `${path}: status must be unverified / testing / validated / invalidated (\`${value}\` is ignored).`,
  badChoice: (key, allowed, value) =>
    `${key} must be one of ${allowed.join(" / ")} (\`${value}\` is ignored; the default ${key} is used).`,
  badColor: (key, value) =>
    `${key} must be a color such as '#d9480f', a color name, or rgb() (\`${value}\` is ignored; the default color is used).`,
  tabs: (more) =>
    `Tabs are used for indentation${more > 0 ? ` (and on ${more} more line${more > 1 ? "s" : ""})` : ""}. ` +
    `YAML needs spaces.`,
};

const JA: ParseMessages = {
  yamlSyntax: (detail) => `YAML の構文エラー: ${detail}`,
  secondText: "`text:` は 1 項目に 1 つです。項目を増やすときは、行を分けて `- text:` から書いてください。",
  empty: "内容が空です。9枠のキーを持つ `blocks:` を書いてください。",
  topNotMap: "トップレベルは `blocks:` または `canvas:` を持つマップにしてください。",
  unknownKey: (key) => `不明なキー \`${key}\` は無視されます。`,
  missingBlocks: "`blocks:` も `canvas:` もありません。",
  bothSchemas: "`blocks:` と `canvas:` の両方があります。`blocks:` を使います。",
  slotNotList: (path) => `${path}: \`text:\` を持つ項目のリストで書いてください。`,
  itemNotMap: (path) => `${path}: \`text:\` を持つマップ、または文字列で書いてください。`,
  notString: (path) => `${path}: 文字列で書いてください。`,
  badStatus: (path, value) =>
    `${path}: status は unverified / testing / validated / invalidated のいずれかです（\`${value}\` は無視）。`,
  badChoice: (key, allowed, value) =>
    `${key} は ${allowed.join(" / ")} のいずれかです（\`${value}\` は無視して既定の ${key} で描画）。`,
  badColor: (key, value) =>
    `${key} は '#d9480f' のような色、色の名前、rgb() のいずれかで書いてください（\`${value}\` は無視して既定の色で描画）。`,
  tabs: (more) =>
    `インデントにタブ文字が使われています${more > 0 ? `（ほか ${more} 行）` : ""}。YAML ではスペースで字下げしてください。`,
};

export function parseMessages(lang: Lang = "en"): ParseMessages {
  return lang === "ja" ? JA : EN;
}

export const SLOT_LABELS: Record<string, string> = {
  problem: "Problem",
  solution: "Solution",
  key_metrics: "Key Metrics",
  unique_value_proposition: "Unique Value Proposition",
  unfair_advantage: "Unfair Advantage",
  channels: "Channels",
  customer_segments: "Customer Segments",
  cost_structure: "Cost Structure",
  revenue_streams: "Revenue Streams",
};

/** One-line prompts under each label, as on a printed Lean Canvas worksheet. */
export const SLOT_HINTS: Record<string, string> = {
  problem: "Top 1–3 problems",
  solution: "Top 3 features",
  key_metrics: "Key numbers to track",
  unique_value_proposition: "Why you are different",
  unfair_advantage: "Hard to copy or buy",
  channels: "Path to customers",
  customer_segments: "Target customers",
  cost_structure: "Fixed and variable costs",
  revenue_streams: "Pricing, revenue model, margins",
};

/** Tape labels that group the boxes on the sketch skin. */
export const GROUP_LABELS = {
  product: "Product",
  value: "Value",
  market: "Market",
  economics: "Economics",
} as const;

/** The printed heading and field names of the form skin's header. */
export const FORM_TEXT = {
  heading: "Lean Canvas",
  project: "Project",
  date: "Date",
  iteration: "Iteration",
} as const;

export const SUB_LABELS: Record<string, string> = {
  existing_alternatives: "Existing Alternatives",
  high_level_concept: "High-Level Concept",
  early_adopters: "Early Adopters",
};

/** The block a user starts from, in their default `skin`. `skins` are the ones this build offers, listed beside `skin:`. */
export function leanCanvasTemplate(skin: SkinName = "note", skins: readonly SkinName[] = skinsFor(EDITION)): string {
  return `title: Lean Canvas
version: v1.0
date: YYYY-MM
skin: ${skin} # ${skins.join(" / ")}
# corner: auto # auto / round / square
blocks:
  # 1. Problem [Left column, top & bottom]
  problem:
    items:
      - text: Top problem
        status: unverified # unverified | testing | validated | invalidated
        risk: medium
      - Another problem, see [[Interviews]] # add items with "- "; link notes with [[ ]]
    existing_alternatives:
      - How this is solved today
  # 4. Solution [Middle-left, top]
  solution:
    items:
      - Simplest solution for the top problem
  # 8. Key Metrics [Middle-left, bottom]
  key_metrics:
    items:
      - Key metric
  # 3. Unique Value Proposition [Center, top & bottom]
  unique_value_proposition:
    items:
      - Promise that makes this worth attention
    high_level_concept:
      - X for Y
  # 9. Unfair Advantage [Middle-right, top]
  unfair_advantage:
    items:
      - Advantage that is hard to copy or buy
  # 5. Channels [Middle-right, bottom]
  channels:
    items:
      - Path to early adopters
  # 2. Customer Segments [Right column, top & bottom]
  customer_segments:
    items:
      - text: Target customer
        status: unverified
        risk: medium
    early_adopters:
      - Who feels the problem most today
  # 7. Cost Structure [Bottom-left]
  cost_structure:
    items:
      - Main cost
  # 6. Revenue Streams [Bottom-right]
  revenue_streams:
    items:
      - How this makes money`;
}
