import { isMap, isScalar, isSeq, type Node as YamlNode } from "yaml";
import type { Diagnostic } from "./types";
import {
  CORNER_NAMES,
  MODE_NAMES,
  SLOT_KEYS,
  STATUSES,
  type CanvasItem,
  type LeanCanvasDoc,
  type SkinName,
  type SlotContent,
  type SlotKey,
  type SubKey,
  SUB_KEYS,
  SUB_SLOT,
  type Status,
} from "./types";
import type { ParseMessages } from "./i18n";

const TOP_KEYS = new Set(["title", "version", "date", "skin", "mode", "corner", "risk_color", "blocks", "canvas", "meta"]);
/** Colors go into style attributes as they are, so only these plain forms are let through. */
const CSS_COLOR = /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|[a-z]+|(?:rgb|hsl)a?\([0-9.,%\s/]+\))$/i;

const SKILL_TOP = new Set([
  "meta",
  "canvas",
  "review_risks",
  "review_stages",
  "review_fragile_hypothesis",
  "review_rank",
  "review_personal",
  "review_problem",
  "review_investor",
]);
const ITEM_KEYS = new Set(["text", "status", "risk"]);

function emptySlots(): Record<SlotKey, SlotContent> {
  return {
    problem: { items: [] },
    solution: { items: [] },
    key_metrics: { items: [] },
    unique_value_proposition: { items: [] },
    unfair_advantage: { items: [] },
    channels: { items: [] },
    customer_segments: { items: [] },
    cost_structure: { items: [] },
    revenue_streams: { items: [] },
  };
}

function asItemsFromUnknown(
  value: unknown,
  path: string,
  diagnostics: Diagnostic[],
  t: ParseMessages,
): CanvasItem[] {
  if (value === null || value === undefined) return [];
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    const text = String(value).trim();
    return text ? [{ text }] : [];
  }
  if (Array.isArray(value)) {
    const items: CanvasItem[] = [];
    for (const entry of value) {
      if (typeof entry === "string" || typeof entry === "number") {
        const text = String(entry).trim();
        if (text) items.push({ text });
        continue;
      }
      if (entry && typeof entry === "object" && "text" in entry) {
        const text = String((entry as { text: unknown }).text ?? "").trim();
        if (text) items.push({ text });
        continue;
      }
      diagnostics.push({ severity: "warning", message: t.itemNotMap(path) });
    }
    return items;
  }
  diagnostics.push({ severity: "warning", message: t.slotNotList(path) });
  return [];
}

function prefixed(prefix: string, items: CanvasItem[]): CanvasItem[] {
  return items.map((item) => ({ ...item, text: `${prefix}${item.text}` }));
}

function withSub(items: CanvasItem[], key: SubKey, subItems: CanvasItem[]): SlotContent {
  return subItems.length ? { items, sub: { key, items: subItems } } : { items };
}

export function normalizeYaml(
  data: unknown,
  diagnostics: Diagnostic[],
  t: ParseMessages,
  /** The skins this edition offers; any other `skin:` is reported and left unset. */
  skins: readonly SkinName[],
): LeanCanvasDoc | undefined {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    diagnostics.push({ severity: "error", message: t.topNotMap });
    return undefined;
  }
  const top = data as Record<string, unknown>;
  const hasBlocks = top.blocks !== undefined;
  const hasCanvas = top.canvas !== undefined;
  if (hasBlocks && hasCanvas) {
    diagnostics.push({ severity: "warning", message: t.bothSchemas });
  }
  if (!hasBlocks && !hasCanvas) {
    diagnostics.push({ severity: "error", message: t.missingBlocks });
    return undefined;
  }

  const known = hasBlocks ? TOP_KEYS : SKILL_TOP;
  for (const key of Object.keys(top)) {
    if (!known.has(key) && !(hasBlocks && SKILL_TOP.has(key))) {
      diagnostics.push({ severity: "warning", message: t.unknownKey(key) });
    }
  }

  const doc: LeanCanvasDoc = {
    sourceKind: hasBlocks ? "native" : "skill",
    slots: emptySlots(),
  };

  if (hasBlocks) fillNative(top, doc, diagnostics, t);
  else fillSkill(top, doc, diagnostics, t);

  const skin = readChoice(top.skin, skins);
  const mode = readChoice(top.mode, MODE_NAMES);
  if (top.skin !== undefined && !skin) {
    diagnostics.push({
      severity: "warning",
      message: t.badChoice("skin", skins, String(top.skin)),
    });
  }
  if (top.mode !== undefined && !mode) {
    diagnostics.push({
      severity: "warning",
      message: t.badChoice("mode", MODE_NAMES, String(top.mode)),
    });
  }
  if (skin) doc.skin = skin;
  if (mode) doc.mode = mode;
  const corner = readChoice(top.corner, CORNER_NAMES);
  if (top.corner !== undefined && !corner) {
    diagnostics.push({
      severity: "warning",
      message: t.badChoice("corner", CORNER_NAMES, String(top.corner)),
    });
  }
  if (corner) doc.corner = corner;
  if (top.risk_color !== undefined && top.risk_color !== null) {
    const color = String(top.risk_color).trim();
    if (CSS_COLOR.test(color)) doc.riskColor = color;
    else diagnostics.push({ severity: "warning", message: t.badColor("risk_color", color) });
  }
  if (typeof top.title === "string" || typeof top.title === "number") doc.title = String(top.title);
  if (typeof top.version === "string" || typeof top.version === "number") doc.version = String(top.version);
  if (typeof top.date === "string" || typeof top.date === "number") doc.date = String(top.date);

  if (!doc.title && top.meta && typeof top.meta === "object") {
    const name = (top.meta as { project_name?: unknown }).project_name;
    if (typeof name === "string" && name.trim()) doc.title = name;
  }
  return doc;
}

function readChoice<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

function fillNative(
  top: Record<string, unknown>,
  doc: LeanCanvasDoc,
  diagnostics: Diagnostic[],
  t: ParseMessages,
): void {
  const blocks = top.blocks;
  if (!blocks || typeof blocks !== "object" || Array.isArray(blocks)) {
    diagnostics.push({ severity: "error", message: t.missingBlocks });
    return;
  }
  const map = blocks as Record<string, unknown>;
  for (const key of Object.keys(map)) {
    if (!(SLOT_KEYS as readonly string[]).includes(key) && key !== "existing_alternatives" && key !== "early_adopters") {
      diagnostics.push({ severity: "warning", message: t.unknownKey(key) });
    }
  }
  for (const key of SLOT_KEYS) doc.slots[key] = readBox(map[key], key, diagnostics, t);
  // Earlier versions put existing_alternatives / early_adopters beside their box; still read them there.
  for (const sub of ["existing_alternatives", "early_adopters"] as const) {
    const slot = SUB_SLOT[sub];
    if (map[sub] === undefined || doc.slots[slot].sub) continue;
    doc.slots[slot] = withSub(doc.slots[slot].items, sub, readSubItems(map[sub], sub, diagnostics, t));
  }
}

/** The sub-area each box may hold: existing_alternatives in problem, and so on. */
const BOX_SUB: Partial<Record<SlotKey, SubKey>> = Object.fromEntries(SUB_KEYS.map((sub) => [SUB_SLOT[sub], sub]));

/**
 * A box is a list of items, or a map with `items:` and, for the three boxes that have one, its sub-area:
 * `problem: { items, existing_alternatives }`, `unique_value_proposition: { items, high_level_concept }`,
 * `customer_segments: { items, early_adopters }`. The promise also takes a single `text:` (or `headline:`).
 */
function readBox(value: unknown, key: SlotKey, diagnostics: Diagnostic[], t: ParseMessages): SlotContent {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { items: readNativeItems(value, key, diagnostics, t) };
  }
  const rec = value as Record<string, unknown>;
  const sub = BOX_SUB[key];
  const uvp = key === "unique_value_proposition";
  for (const field of Object.keys(rec)) {
    if (field === "items" || field === sub || (uvp && (field === "text" || field === "headline"))) continue;
    diagnostics.push({ severity: "warning", message: t.unknownKey(`${key}.${field}`) });
  }
  const items = readNativeItems(rec.items, `${key}.items`, diagnostics, t);
  if (uvp && items.length === 0) {
    const text = String(rec.text ?? rec.headline ?? "").trim();
    if (text) items.push({ text });
  }
  return sub ? withSub(items, sub, readSubItems(rec[sub], `${key}.${sub}`, diagnostics, t)) : { items };
}

/** A sub-area holds only items, so it is a plain list; `items:` as in the boxes works too. */
function readSubItems(value: unknown, path: string, diagnostics: Diagnostic[], t: ParseMessages): CanvasItem[] {
  if (!value || typeof value !== "object" || Array.isArray(value) || !("items" in value)) {
    return readNativeItems(value, path, diagnostics, t);
  }
  for (const field of Object.keys(value)) {
    if (field !== "items") diagnostics.push({ severity: "warning", message: t.unknownKey(`${path}.${field}`) });
  }
  return readNativeItems(value.items, `${path}.items`, diagnostics, t);
}

function isMapWithText(value: unknown): boolean {
  return !!value && typeof value === "object" && !Array.isArray(value) && "text" in value;
}

/** `- Note: more` reads as a one-key map; it was meant as one line of text. */
function lineWithColon(rec: Record<string, unknown>): string | undefined {
  const keys = Object.keys(rec);
  if (keys.length !== 1 || ITEM_KEYS.has(keys[0])) return undefined;
  const value = rec[keys[0]];
  return typeof value === "string" || typeof value === "number" ? `${keys[0]}: ${String(value).trim()}` : undefined;
}

/** An item's text. A list is one item written over several lines; "" when it cannot be read as text. */
function readText(value: unknown): string {
  if (!Array.isArray(value)) return value === undefined || value === null || typeof value === "object" ? "" : String(value).trim();
  const lines = value.map((v) => (v && typeof v === "object" ? (Array.isArray(v) ? undefined : lineWithColon(v as Record<string, unknown>)) : String(v ?? "").trim()));
  if (lines.includes(undefined)) return "";
  return lines.filter(Boolean).join("\n");
}

function readNativeItems(
  value: unknown,
  path: string,
  diagnostics: Diagnostic[],
  t: ParseMessages,
): CanvasItem[] {
  if (value === undefined || value === null) return [];
  // `items:` with a lone `text:` right under it: the dash was left out, and one item is clearly meant.
  if (isMapWithText(value)) return readNativeItems([value], path, diagnostics, t);
  if (!Array.isArray(value)) {
    if (typeof value === "string") return value.trim() ? [{ text: value.trim() }] : [];
    diagnostics.push({ severity: "warning", message: t.slotNotList(path) });
    return [];
  }
  const items: CanvasItem[] = [];
  value.forEach((entry, i) => {
    const itemPath = `${path}[${i}]`;
    if (typeof entry === "string" || typeof entry === "number") {
      const text = String(entry).trim();
      if (text) items.push({ text });
      return;
    }
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      diagnostics.push({ severity: "warning", message: t.itemNotMap(itemPath) });
      return;
    }
    const rec = entry as Record<string, unknown>;
    const line = lineWithColon(rec);
    if (line !== undefined) {
      items.push({ text: line });
      return;
    }
    for (const key of Object.keys(rec)) {
      if (!ITEM_KEYS.has(key)) diagnostics.push({ severity: "warning", message: t.unknownKey(`${itemPath}.${key}`) });
    }
    const text = readText(rec.text);
    if (!text) {
      diagnostics.push({ severity: "warning", message: t.notString(`${itemPath}.text`) });
      return;
    }
    const item: CanvasItem = { text };
    if (rec.status !== undefined) {
      const status = String(rec.status);
      if ((STATUSES as readonly string[]).includes(status)) item.status = status as Status;
      else diagnostics.push({ severity: "warning", message: t.badStatus(`${itemPath}.status`, status) });
    }
    if (rec.risk !== undefined && rec.risk !== null) item.risk = String(rec.risk);
    items.push(item);
  });
  return items;
}


function fillSkill(
  top: Record<string, unknown>,
  doc: LeanCanvasDoc,
  diagnostics: Diagnostic[],
  t: ParseMessages,
): void {
  const canvas = top.canvas;
  if (!canvas || typeof canvas !== "object" || Array.isArray(canvas)) {
    diagnostics.push({ severity: "error", message: t.missingBlocks });
    return;
  }
  const c = canvas as Record<string, unknown>;
  const problem = asMap(c.problem);
  doc.slots.problem = withSub(
    asItemsFromUnknown(problem.top_3_problems, "canvas.problem.top_3_problems", diagnostics, t),
    "existing_alternatives",
    asItemsFromUnknown(problem.existing_alternatives, "canvas.problem.existing_alternatives", diagnostics, t),
  );
  const solution = asMap(c.solution);
  doc.slots.solution = {
    items: asItemsFromUnknown(solution.top_3_features ?? c.solution, "canvas.solution", diagnostics, t),
  };
  const customers = asMap(c.customer_segments);
  doc.slots.customer_segments = withSub(
    asItemsFromUnknown(customers.target_customers, "canvas.customer_segments.target_customers", diagnostics, t),
    "early_adopters",
    asItemsFromUnknown(customers.early_adopters, "canvas.customer_segments.early_adopters", diagnostics, t),
  );
  const uvp = asMap(c.unique_value_proposition);
  const headline = String(uvp.headline ?? uvp.text ?? "").trim();
  const concept = uvp.high_level_concept === undefined ? undefined : String(uvp.high_level_concept).trim();
  doc.slots.unique_value_proposition = withSub(
    headline ? [{ text: headline }] : [],
    "high_level_concept",
    concept ? [{ text: concept }] : [],
  );
  const metrics = asMap(c.key_metrics);
  doc.slots.key_metrics = {
    items: [
      ...labelItem("Acquisition: ", metrics.acquisition),
      ...labelItem("Activation: ", metrics.activation),
      ...labelItem("Retention: ", metrics.retention),
    ],
  };
  const channels = asMap(c.channels);
  doc.slots.channels = {
    items: asItemsFromUnknown(
      channels.inbound_and_outbound ?? c.channels,
      "canvas.channels",
      diagnostics,
      t,
    ),
  };
  const unfair = asMap(c.unfair_advantage);
  doc.slots.unfair_advantage = {
    items: asItemsFromUnknown(unfair.defensibility ?? c.unfair_advantage, "canvas.unfair_advantage", diagnostics, t),
  };
  const cost = asMap(c.cost_structure);
  doc.slots.cost_structure = {
    items: [
      ...prefixed("Fixed: ", asItemsFromUnknown(cost.fixed_costs, "canvas.cost_structure.fixed_costs", diagnostics, t)),
      ...prefixed(
        "Variable: ",
        asItemsFromUnknown(cost.variable_costs, "canvas.cost_structure.variable_costs", diagnostics, t),
      ),
    ],
  };
  const revenue = asMap(c.revenue_streams);
  doc.slots.revenue_streams = {
    items: [
      ...labelItem("Model: ", revenue.monetization_model),
      ...labelItem("Pricing: ", revenue.pricing),
      ...labelItem("LTV: ", revenue.lifetime_value_estimate),
    ],
  };
  if (typeof (top.meta as { last_updated?: unknown } | undefined)?.last_updated === "string") {
    doc.date = String((top.meta as { last_updated: string }).last_updated);
  }
  if (typeof (top.meta as { iteration?: unknown } | undefined)?.iteration === "string") {
    doc.version = String((top.meta as { iteration: string }).iteration);
  }
}

function asMap(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function labelItem(prefix: string, value: unknown): CanvasItem[] {
  if (value === undefined || value === null) return [];
  const text = String(value).trim();
  return text ? [{ text: `${prefix}${text}` }] : [];
}

export function yamlNodeToJs(node: YamlNode | null): unknown {
  if (node === null) return null;
  if (isScalar(node)) return node.value;
  if (isSeq(node)) return node.items.map((item) => yamlNodeToJs(item as YamlNode | null));
  if (isMap(node)) {
    const out: Record<string, unknown> = {};
    for (const pair of node.items) {
      const key = isScalar(pair.key) ? String(pair.key.value) : "";
      out[key] = yamlNodeToJs((pair.value as YamlNode | null) ?? null);
    }
    return out;
  }
  return null;
}
