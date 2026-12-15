import { SLOT_KEYS, type CanvasItem, type CanvasLayout, type LeanCanvasDoc, type MeasureText, type SlotBox, type SlotKey } from "./types";
import { SLOT_LABELS } from "./i18n";
import { parseInline } from "./links";
import type { SkinLook } from "./skin";

const COLS = [1.15, 1, 1.2, 1, 1.15];
const MIN_SLOT_H = 144;
const MIN_SPLIT_H = 72;
const MIN_BOTTOM_H = 88;
/** Room a sub-area takes above its lines: a gap, the dashed divider, and its small label. */
export const SUB_HEAD = 34;

export const DEFAULT_LOOK: Pick<SkinLook, "pad" | "headerH" | "lineH" | "titleH" | "bodySize" | "gridPad" | "gap"> = {
  pad: 14,
  headerH: 34,
  lineH: 20,
  titleH: 40,
  bodySize: 13,
  gridPad: 0,
  gap: 0,
};

export function layoutCanvas(
  doc: LeanCanvasDoc,
  measure: MeasureText,
  fontFamily: string,
  width = 960,
  look: Pick<SkinLook, "pad" | "headerH" | "lineH" | "titleH" | "bodySize" | "gridPad" | "gap"> & { fields?: boolean } = DEFAULT_LOOK,
): CanvasLayout {
  const font = `${look.bodySize}px ${fontFamily}`;
  const innerW = Math.max(200, width - look.gridPad * 2 - look.gap * 4);
  const total = COLS.reduce((a, b) => a + b, 0);
  const colW = COLS.map((c) => (c / total) * innerW);
  const xAt = (i: number) => look.gridPad + colW.slice(0, i).reduce((a, b) => a + b, 0) + look.gap * i;
  const mid = look.gridPad + (width - look.gridPad * 2 - look.gap) / 2;

  const contentH = (key: SlotKey, w: number): number => {
    const slot = doc.slots[key];
    const inner = Math.max(40, w - look.pad * 2);
    const lines = Math.max(1, itemLineCount(slot.items, inner, measure, font));
    const sub = slot.sub ? SUB_HEAD + itemLineCount(slot.sub.items, inner, measure, font) * look.lineH : 0;
    return look.headerH + look.pad + lines * look.lineH + sub + look.pad;
  };

  const solNeed = Math.max(MIN_SPLIT_H, contentH("solution", colW[1]));
  const metNeed = Math.max(MIN_SPLIT_H, contentH("key_metrics", colW[1]));
  const unfNeed = Math.max(MIN_SPLIT_H, contentH("unfair_advantage", colW[3]));
  const chNeed = Math.max(MIN_SPLIT_H, contentH("channels", colW[3]));
  const topH = Math.max(
    MIN_SLOT_H,
    contentH("problem", colW[0]),
    contentH("unique_value_proposition", colW[2]),
    contentH("customer_segments", colW[4]),
    solNeed + metNeed + look.gap,
    unfNeed + chNeed + look.gap,
  );
  const stacked = topH - look.gap;
  const solH = Math.min(Math.max(solNeed, Math.round(stacked * 0.55)), stacked - metNeed);
  const metH = stacked - solH;
  const unfH = Math.min(Math.max(unfNeed, Math.round(stacked * 0.5)), stacked - chNeed);
  const chH = stacked - unfH;
  // A form keeps its printed header even with nothing filled in.
  const titleH = doc.title || doc.version || doc.date || look.fields ? look.titleH : 0;
  const costW = look.gap > 0 ? mid - look.gridPad : mid;
  const revenueW = look.gap > 0 ? width - look.gridPad - (mid + look.gap) : width - mid;
  const bottomH = Math.max(
    MIN_BOTTOM_H,
    contentH("cost_structure", costW),
    contentH("revenue_streams", revenueW),
  );

  const y0 = titleH + look.gridPad;
  const splitGap = look.gap;
  const boxes: SlotBox[] = [
    { key: "problem", x: xAt(0), y: y0, w: colW[0], h: topH },
    { key: "solution", x: xAt(1), y: y0, w: colW[1], h: solH },
    { key: "key_metrics", x: xAt(1), y: y0 + solH + splitGap, w: colW[1], h: metH },
    { key: "unique_value_proposition", x: xAt(2), y: y0, w: colW[2], h: topH },
    { key: "unfair_advantage", x: xAt(3), y: y0, w: colW[3], h: unfH },
    { key: "channels", x: xAt(3), y: y0 + unfH + splitGap, w: colW[3], h: chH },
    { key: "customer_segments", x: xAt(4), y: y0, w: colW[4], h: topH },
    { key: "cost_structure", x: look.gridPad, y: y0 + topH + splitGap, w: costW, h: bottomH },
    {
      key: "revenue_streams",
      x: look.gap > 0 ? mid + look.gap : mid,
      y: y0 + topH + splitGap,
      w: revenueW,
      h: bottomH,
    },
  ];

  for (const key of SLOT_KEYS) {
    if (!boxes.some((b) => b.key === key)) throw new Error(`missing slot ${key}`);
  }

  return { width, height: titleH + look.gridPad + topH + look.gap + bottomH + look.gridPad, titleH, boxes };
}

export function wrapLines(text: string, width: number, measure: MeasureText, font: string): string[] {
  if (!text) return [""];
  return text.split("\n").flatMap((line) => wrapOneLine(line, width, measure, font));
}

export function wrapItemLines(
  text: string,
  meta: string,
  width: number,
  measure: MeasureText,
  font: string,
): string[] {
  const lines = wrapLines(text, width, measure, font);
  if (!meta) return lines;
  const last = lines[lines.length - 1] ?? "";
  if (last && measure(last + meta, font) <= width) {
    lines[lines.length - 1] = last + meta;
    return lines;
  }
  return lines.concat(wrapLines(meta.trim(), width, measure, font));
}

function wrapOneLine(text: string, width: number, measure: MeasureText, font: string): string[] {
  if (!text) return [""];
  const words = tokenize(text);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current + word;
    if (current && measure(next, font) > width) {
      lines.push(current.trimEnd());
      current = word.trimStart();
    } else {
      current = next;
    }
    // A single word wider than the box (a long URL, say) is cut wherever it has to be.
    while (measure(current, font) > width && [...current].length > 1) {
      const head = fitPrefix(current, width, measure, font);
      lines.push(head);
      current = current.slice(head.length);
    }
  }
  if (current) lines.push(current.trimEnd());
  return lines.length ? lines : [""];
}

/** The longest start of `text` that fits in `width`, at least one character. */
function fitPrefix(text: string, width: number, measure: MeasureText, font: string): string {
  let head = "";
  for (const ch of text) {
    if (head && measure(head + ch, font) > width) break;
    head += ch;
  }
  return head;
}

/** How far item text is set in to make room for its bullet. */
export const BULLET_INDENT = 12;

/** Two or more items take bullets, so it shows where each one starts; a lone item needs none. */
export function itemIndent(items: CanvasItem[]): number {
  return items.length > 1 ? BULLET_INDENT : 0;
}

export function itemLineCount(items: CanvasItem[], boxWidth: number, measure: MeasureText, font: string): number {
  const width = boxWidth - itemIndent(items);
  let lines = 0;
  for (const item of items) {
    lines += wrapItemLines(parseInline(item.text).text, itemMeta(item.status, item.risk), width, measure, font).length;
  }
  return lines;
}

/** Characters that may break anywhere: CJK ideographs, kana, hangul, and full-width forms. */
const CJK = /[\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/;
/** Kinsoku: never start a line with these (closing marks, small kana, the long-vowel mark)... */
const NO_LINE_START = new Set([..."、。，．・：；？！ー々ゝゞヽヾぁぃぅぇぉっゃゅょゎゕゖァィゥェォッャュョヮヵヶ）」』】〕〉》〙〗｝］…‥,.:;?!)]}"]);
/** ...and never end a line with these opening marks. */
const NO_LINE_END = new Set([..."（「『【〔〈《〘〖｛［([{"]);

/**
 * Splits text into the pieces a line may break between: runs of spaces, Latin words, and single CJK
 * characters, with closing marks kept on the piece before them and opening marks on the piece after.
 */
function tokenize(text: string): string[] {
  const raw: string[] = [];
  let word = "";
  for (const ch of text) {
    const space = /\s/.test(ch);
    if (space || CJK.test(ch)) {
      if (word) raw.push(word);
      word = "";
      const last = raw[raw.length - 1];
      if (space && last !== undefined && /^\s+$/.test(last)) raw[raw.length - 1] = last + ch;
      else raw.push(ch);
    } else {
      word += ch;
    }
  }
  if (word) raw.push(word);

  const tokens: string[] = [];
  for (const token of raw) {
    const prev = tokens[tokens.length - 1];
    const glue =
      prev !== undefined &&
      !/^\s/.test(token) &&
      !/\s$/.test(prev) &&
      (NO_LINE_START.has([...token][0]) || NO_LINE_END.has([...prev].pop()!) || (!CJK.test(token) && !CJK.test([...prev].pop()!)));
    if (glue) tokens[tokens.length - 1] = prev + token;
    else tokens.push(token);
  }
  return tokens;
}

/** Symbols for status and risk, so they do not read as part of the item's text. unverified is the default and shows nothing. */
export const STATUS_MARKS: Record<string, string> = { testing: "◐", validated: "✓", invalidated: "✕" };
export const RISK_MARKS: Record<string, string> = { high: "▲", medium: "△", low: "▽" };

export interface MetaPart {
  kind: "status" | "risk";
  /** The status or risk as written, for tooltips. */
  value: string;
  /** What is drawn: a symbol, or the risk text itself when it is not low / medium / high. */
  mark: string;
}

export function metaParts(status?: string, risk?: string): MetaPart[] {
  const parts: MetaPart[] = [];
  const s = status && STATUS_MARKS[status];
  if (s) parts.push({ kind: "status", value: status, mark: s });
  const r = risk?.trim();
  if (r) parts.push({ kind: "risk", value: r, mark: RISK_MARKS[r.toLowerCase()] ?? r });
  return parts;
}

export function itemMeta(status?: string, risk?: string): string {
  const parts = metaParts(status, risk);
  return parts.length ? ` ${parts.map((p) => p.mark).join(" ")}` : "";
}

export { SLOT_LABELS };
