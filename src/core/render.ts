import { FORM_TEXT, GROUP_LABELS, SLOT_HINTS, SLOT_LABELS, SUB_LABELS } from "./i18n";
import { SUB_HEAD, itemIndent, itemMeta, layoutCanvas, metaParts, wrapItemLines, type MetaPart } from "./layout";
import { doodleHtml, doodleSvg } from "./icons";
import { escapeHtml, escapeXml, lineSpans, parseInline, type Span } from "./links";
import { GROUP_KEYS, HAND_FONT, riskColorFor, PEN_FONT, SLOT_ORDER, formHeadingFont, skinFont, skinLook, skinSurface, slotPaint, type SkinLook, type SlotPaint } from "./skin";
import type { CanvasItem, CanvasLayout, CornerName, LeanCanvasDoc, MeasureText, SkinName, SlotKey, Theme } from "./types";

export function renderHtml(
  doc: LeanCanvasDoc,
  layout: CanvasLayout,
  skin: SkinName,
  theme: Theme,
  corner: CornerName = "auto",
): string {
  const look = skinLook(skin, corner);
  const surface = skinSurface(skin, theme);
  const cards = look.frame === "cards";
  const slots = layout.boxes
    .map((box) => {
      const colors = slotPaint(skin, box.key, theme);
      const frame = cards
        ? `border:${colors.stroke ? `${look.strokeWidth}px solid ${colors.stroke}` : "0"};` +
          `border-radius:${look.hand ? HAND_RADII[SLOT_ORDER[box.key] % HAND_RADII.length] : `${look.slotRadius}px`};` +
          (look.topRule && colors.rule ? `border-top:${look.topRule}px solid ${colors.rule};` : "")
        : `border-color:${surface.border};`;
      const tone = colors.tone
        ? `background-image:radial-gradient(${colors.tone} 0.9px, transparent 1.2px);background-size:6px 6px;`
        : "";
      const mark = look.mark && colors.mark
        ? `<span class="lc-mark" aria-hidden="true" style="color:${colors.mark}">${SLOT_ORDER[box.key]}</span>`
        : "";
      const badge = colors.badge
        ? `<span class="lc-num" style="background:${colors.badge};color:${colors.badgeText ?? theme.background}">${SLOT_ORDER[box.key]}</span>`
        : "";
      const hint = look.hint ? `<div class="lc-hint" style="color:${colors.muted ?? theme.muted}">${escapeHtml(SLOT_HINTS[box.key])}</div>` : "";
      return (
        `<section class="lc-slot lc-${box.key}" data-slot="${box.key}" ` +
        `style="grid-area:${gridArea(box.key)};min-height:${Math.round(box.h)}px;background:${colors.fill};${tone}${frame}">` +
        mark +
        `<div class="lc-h" style="color:${colors.headerText};font-size:${look.labelSize}px;font-weight:${look.labelWeight};${look.hand ? `font-family:${escapeHtml(HAND_FONT)};` : ""}">${look.dot && colors.dot ? `<span class="lc-dot" style="background:${colors.dot}"></span>` : ""}${escapeHtml(labelText(box.key, look))}${badge}${look.doodle && colors.doodle ? doodleHtml(box.key, colors.headerText, colors.doodle, 24) : ""}</div>` +
        hint +
        `<div class="lc-b" style="color:${colors.body ?? theme.text}">${slotBody(doc, box.key, colors.accent ?? theme.accent, colors.muted ?? theme.muted, doc.riskColor ?? riskColorFor(theme), look.doodle ? colors : undefined)}</div>` +
        `</section>`
      );
    })
    .join("");
  const heading = look.fields ? formTitleHtml(doc, surface, slotPaint(skin, "problem", theme), formHeadingFont(theme.fontFamily)) : titleHtml(doc, look, surface);
  const outline = look.fields ? `border:${look.frameWidth}px solid ${surface.border};` : "";
  const grid = cards ? ` style="gap:${look.gap}px;padding:${look.gridPad}px;${outline}"` : "";
  // Item text takes the skin's font (handwriting on the form); labels and headings keep the theme font.
  const pen = look.pen ? ` is-pen` : "";
  return (
    `<div class="lc-canvas is-skin-${skin} is-frame-${look.frame} is-label-${look.label}${look.shadow ? " has-shadow" : ""}${pen}" ` +
    `style="background:${surface.background};color:${theme.text};` +
    `font-family:${escapeHtml(theme.fontFamily)};--lc-pen:${escapeHtml(skinFont(skin, theme))};` +
    `border-color:${surface.border};border-width:${look.fields ? 0 : look.frameWidth}px;` +
    `border-radius:${look.radius}px;">` +
    heading +
    `<div class="lc-grid"${grid}>${slots}${look.hand ? tapesHtml((group) => slotPaint(skin, GROUP_KEYS[group], theme)) : ""}</div></div>`
  );
}

export function renderSvg(
  doc: LeanCanvasDoc,
  layout: CanvasLayout,
  skin: SkinName,
  theme: Theme,
  measure: MeasureText,
  corner: CornerName = "auto",
): string {
  const look = skinLook(skin, corner);
  const fontFamily = skinFont(skin, theme);
  const font = `${look.bodySize}px ${fontFamily}`;
  const surface = skinSurface(skin, theme);
  const family = escapeXml(fontFamily);
  // Printed parts (labels, hints, numbers) keep the theme font even where items are handwritten.
  const print = escapeXml(theme.fontFamily);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}">`,
    `<rect width="100%" height="100%" rx="${look.radius}" fill="${escapeXml(surface.background)}"/>`,
  ];
  if (look.shadow) {
    parts.push(
      `<defs><filter id="lc-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#101828" flood-opacity="0.05"/><feDropShadow dx="0" dy="4" stdDeviation="6" flood-color="#101828" flood-opacity="0.06"/></filter></defs>`,
    );
  }
  if (look.fields) {
    parts.push(...formTitleSvg(doc, look, surface, slotPaint(skin, "problem", theme), theme.fontFamily, layout));
  } else if (layout.titleH > 0) {
    parts.push(...titleSvg(doc, look, surface, look.hand ? HAND_FONT : fontFamily, measure, layout.width));
  }
  for (const box of layout.boxes) {
    const colors = slotPaint(skin, box.key, theme);
    const rx = look.slotRadius;
    const stroke =
      look.frame === "cards" && colors.stroke
        ? ` stroke="${escapeXml(colors.stroke)}" stroke-width="${look.strokeWidth}"`
        : "";
    const shadow = look.shadow ? ` filter="url(#lc-shadow)"` : "";
    if (look.hand) {
      parts.push(...sketchBox(box.x, box.y, box.w, box.h, colors, look.strokeWidth, box.key));
    } else {
      parts.push(
        `<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="${rx}" fill="${escapeXml(colors.fill)}"${stroke}${shadow}/>`,
      );
    }
    if (colors.tone) {
      parts.push(
        `<pattern id="lc-tone-${box.key}" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="0.9" fill="${escapeXml(colors.tone)}"/></pattern>`,
        `<rect x="${box.x + look.strokeWidth}" y="${box.y + look.strokeWidth}" width="${box.w - look.strokeWidth * 2}" height="${box.h - look.strokeWidth * 2}" rx="${Math.max(0, rx - look.strokeWidth)}" fill="url(#lc-tone-${box.key})"/>`,
      );
    }
    if (look.mark && colors.mark) {
      // An oversized panel number, tucked into the bottom-right corner behind the text.
      parts.push(
        `<text x="${box.x + box.w - 10}" y="${box.y + box.h - 10}" text-anchor="end" fill="${escapeXml(colors.mark)}" font-size="56" font-weight="800" font-style="italic" font-family="${print}">${SLOT_ORDER[box.key]}</text>`,
      );
    }
    if (look.topRule && colors.rule) {
      parts.push(`<rect x="${box.x}" y="${box.y}" width="${box.w}" height="${look.topRule}" fill="${escapeXml(colors.rule)}"/>`);
    }
    const label = escapeXml(labelText(box.key, look));
    const tracking = look.label === "plain" ? "" : ` letter-spacing="${LABEL_TRACKING[look.label]}"`;
    let labelY = box.y + 20;
    {
      if (look.label === "plain" || look.label === "badge" || look.label === "caps") labelY = box.y + 22;
      if (look.label === "index") labelY = box.y + look.topRule + 18;
      let size = look.labelSize;
      if (look.label === "badge" || look.label === "caps" || look.doodle) {
        // Shrink a long name rather than run past the box or into the number badge or doodle.
        const room = box.w - look.pad * 2 - (look.label === "badge" ? 26 : look.doodle ? 32 : 0);
        const caps = look.label === "caps" ? 1.38 : 1.1;
        const need = measure(labelText(box.key, look), `${look.labelWeight} ${size}px ${fontFamily}`) * caps;
        if (need > room) size = Math.max(9.5, Math.floor((size * room) / need * 2) / 2);
      }
      let labelX = box.x + look.pad;
      if (look.dot && colors.dot) {
        parts.push(`<circle cx="${labelX + 3.5}" cy="${labelY - size * 0.35}" r="3.5" fill="${escapeXml(colors.dot)}"/>`);
        labelX += 14;
      }
      parts.push(
        `<text x="${labelX}" y="${labelY}" fill="${escapeXml(colors.headerText)}" font-size="${size}" font-weight="${look.labelWeight}"${tracking} font-family="${look.hand ? escapeXml(HAND_FONT) : print}">${label}</text>`,
      );
    }
    if (look.doodle && colors.doodle) {
      parts.push(doodleSvg(box.key, colors.headerText, colors.doodle, box.x + box.w - look.pad - 24, box.y + 7, 24));
    }
    if (look.label === "badge" && colors.badge) {
      const cx = box.x + box.w - look.pad - 9;
      const cy = labelY - look.labelSize * 0.35;
      parts.push(
        `<circle cx="${cx}" cy="${cy}" r="9" fill="${escapeXml(colors.badge)}"/>`,
        `<text x="${cx}" y="${cy + 3.6}" text-anchor="middle" fill="${escapeXml(colors.badgeText ?? theme.background)}" font-size="10.5" font-weight="700" font-family="${print}">${SLOT_ORDER[box.key]}</text>`,
      );
    }
    if (look.hint) {
      parts.push(
        `<text x="${box.x + look.pad}" y="${labelY + 16}" fill="${escapeXml(colors.muted ?? theme.muted)}" font-size="11" font-family="${print}">${escapeXml(SLOT_HINTS[box.key])}</text>`,
      );
    }
    if (look.label === "rule") {
      parts.push(
        `<line x1="${box.x + look.pad}" y1="${box.y + 24}" x2="${box.x + look.pad + 18}" y2="${box.y + 24}" stroke="${escapeXml(colors.headerText)}" stroke-opacity="0.4"/>`,
      );
    }
    const accent = colors.accent ?? theme.accent;
    const muted = colors.muted ?? theme.muted;
    const risk = doc.riskColor ?? riskColorFor(theme);
    const body = escapeXml(colors.body ?? theme.text);
    const inner = box.w - look.pad * 2;
    const text = (y: number, line: ItemLine) =>
      (line.bullet
        ? `<circle cx="${box.x + look.pad + 3}" cy="${y - look.bodySize * 0.35}" r="2" fill="${line.bullet === "body" ? body : escapeXml(line.bullet)}" fill-opacity="0.6"/>`
        : "") +
      `<text x="${box.x + look.pad + line.indent}" y="${y}" fill="${body}" font-size="${look.bodySize}" font-family="${family}">${line.svg}</text>`;
    const slot = doc.slots[box.key];
    // The sub-area hangs from the bottom of the box, as on the printed worksheet.
    const subLines = slot.sub ? itemLines(slot.sub.items, inner, measure, font, accent, muted, risk) : [];
    const subTop = slot.sub ? box.y + box.h - look.pad - subLines.length * look.lineH - SUB_HEAD + 6 : box.y + box.h;
    const firstY = box.y + look.headerH + look.pad + look.bodySize - 3;
    itemLines(slot.items, inner, measure, font, accent, muted, risk).forEach((line, i) => {
      const y = firstY + i * look.lineH;
      if (y > subTop - 6) return;
      parts.push(text(y, line));
    });
    if (slot.sub) {
      parts.push(
        `<line x1="${box.x + look.pad}" y1="${subTop}" x2="${box.x + box.w - look.pad}" y2="${subTop}" stroke="${escapeXml(muted)}" stroke-opacity="0.55" stroke-dasharray="3 3"/>`,
        look.doodle
          ? `<text x="${box.x + look.pad}" y="${subTop + 19}" fill="${escapeXml(colors.headerText)}" font-size="12.5" font-weight="700" font-family="${print}">${escapeXml(SUB_LABELS[slot.sub.key])}</text>`
          : `<text x="${box.x + look.pad}" y="${subTop + 17}" fill="${escapeXml(muted)}" font-size="10.5" font-weight="650" letter-spacing="0.3" font-family="${print}">${escapeXml(SUB_LABELS[slot.sub.key])}</text>`,
      );
      if (look.doodle && colors.doodle) {
        parts.push(doodleSvg(slot.sub.key, colors.headerText, colors.doodle, box.x + box.w - look.pad - 20, subTop + 4, 20));
      }
      const subFirst = subTop + SUB_HEAD - 6 + look.bodySize - 3;
      subLines.forEach((line, i) => parts.push(text(subFirst + i * look.lineH, line)));
    }
  }
  if (look.frame === "single") parts.push(...frameLines(layout, look, surface.border));
  if (look.hand) parts.push(...tapesSvg(layout, (group) => slotPaint(skin, GROUP_KEYS[group], theme), measure));
  parts.push("</svg>");
  return parts.join("");
}

const LABEL_TRACKING: Record<SkinLook["label"], number> = { rule: 0.8, caps: 0.4, index: 0.5, plain: 0, badge: 0 };

function labelText(key: SlotKey, look: SkinLook): string {
  const raw = SLOT_LABELS[key];
  if (look.label === "index") return `${String(SLOT_ORDER[key]).padStart(2, "0")}  ${raw.toUpperCase()}`;
  return look.label === "rule" || look.label === "caps" ? raw.toUpperCase() : raw;
}

function titleHtml(doc: LeanCanvasDoc, look: SkinLook, surface: ReturnType<typeof skinSurface>): string {
  const { main, meta } = titleParts(doc);
  if (!main && !meta) return "";
  const bits = [
    main
      ? `<span class="lc-title-main" style="font-size:${look.titleSize}px;font-weight:${look.titleWeight}">${escapeHtml(main)}</span>`
      : "",
    meta ? `<span class="lc-title-meta" style="color:${surface.titleMeta}">${escapeHtml(meta)}</span>` : "",
  ];
  const hand = look.hand ? `font-family:${escapeHtml(HAND_FONT)};` : "";
  return `<div class="lc-title" style="color:${surface.titleText};border-color:${surface.border};${hand}">${bits.join("")}</div>`;
}

/** The form's header fields, left to right: what each is called and what the block filled in. */
function formFields(doc: LeanCanvasDoc): { label: string; value: string; width: number }[] {
  return [
    { label: FORM_TEXT.project, value: doc.title ?? "", width: 300 },
    { label: FORM_TEXT.date, value: doc.date ?? "", width: 110 },
    { label: FORM_TEXT.iteration, value: doc.version ?? "", width: 90 },
  ];
}

function formTitleHtml(
  doc: LeanCanvasDoc,
  surface: ReturnType<typeof skinSurface>,
  paint: SlotPaint,
  headingFont: string,
): string {
  const fields = formFields(doc)
    .map(
      (f) =>
        `<div class="lc-field" style="border-color:${surface.border};flex-basis:${f.width}px">` +
        `<span class="lc-fk" style="color:${surface.titleMeta}">${escapeHtml(f.label)}</span>` +
        `<span class="lc-fv" style="color:${paint.body}">${escapeHtml(f.value) || "&nbsp;"}</span></div>`,
    )
    .join("");
  return (
    `<div class="lc-title lc-form-head" style="color:${surface.titleText}">` +
    `<span class="lc-title-main" style="font-family:${escapeHtml(headingFont)}">${escapeHtml(FORM_TEXT.heading)}</span><div class="lc-fields">${fields}</div></div>`
  );
}

function formTitleSvg(
  doc: LeanCanvasDoc,
  look: SkinLook,
  surface: ReturnType<typeof skinSurface>,
  paint: SlotPaint,
  printFont: string,
  layout: CanvasLayout,
): string[] {
  const edge = look.gridPad / 2;
  const print = escapeXml(printFont);
  const pen = escapeXml(PEN_FONT);
  const line = escapeXml(surface.border);
  const h = 38;
  const y = edge + (look.titleH - edge - h) / 2;
  const parts = [
    `<text x="${edge + 2}" y="${y + h / 2 + look.titleSize * 0.35}" fill="${escapeXml(surface.titleText)}" font-size="${look.titleSize}" font-weight="700" font-family="${escapeXml(formHeadingFont(printFont))}">${escapeXml(FORM_TEXT.heading)}</text>`,
  ];
  const fields = formFields(doc);
  const gap = 8;
  let x = layout.width - edge - fields.reduce((sum, f) => sum + f.width, 0) - gap * (fields.length - 1);
  for (const f of fields) {
    parts.push(
      `<rect x="${x}" y="${y}" width="${f.width}" height="${h}" fill="none" stroke="${line}" stroke-width="${look.strokeWidth}"/>`,
      `<text x="${x + 6}" y="${y + 11}" fill="${escapeXml(surface.titleMeta)}" font-size="9" font-style="italic" font-family="${print}">${escapeXml(f.label)}</text>`,
    );
    if (f.value) {
      parts.push(
        `<text x="${x + 8}" y="${y + 30}" fill="${escapeXml(paint.body ?? surface.titleText)}" font-size="15" font-family="${pen}">${escapeXml(f.value)}</text>`,
      );
    }
    x += f.width + gap;
  }
  // The heavy rule around the grid, as on a printed sheet.
  const top = look.titleH + edge;
  parts.push(
    `<rect x="${edge}" y="${top}" width="${layout.width - edge * 2}" height="${layout.height - top - edge}" rx="${look.radius}" fill="none" stroke="${line}" stroke-width="${look.frameWidth}"/>`,
  );
  return parts;
}

/** Slightly uneven corners, so hand-drawn boxes do not all wobble the same way. */
const HAND_RADII = [
  "14px 4px 12px 5px / 4px 12px 5px 14px",
  "5px 13px 4px 12px / 12px 4px 14px 5px",
  "10px 5px 14px 4px / 5px 14px 4px 10px",
];

/** Where the tape strips sit: across the top edge of each column group, and under the bottom row. */
const TAPES: { group: keyof typeof GROUP_LABELS; area: string; angle: number }[] = [
  { group: "product", area: "1 / 1 / 2 / 3", angle: -3 },
  { group: "value", area: "1 / 3 / 2 / 5", angle: 2 },
  { group: "market", area: "1 / 5 / 2 / 7", angle: -2 },
  { group: "economics", area: "3 / 1 / 4 / 7", angle: 1.5 },
];

function tapesHtml(paintFor: (group: keyof typeof GROUP_LABELS) => SlotPaint): string {
  return TAPES.map((tape) => ({ tape, paint: paintFor(tape.group) })).map(
    ({ tape, paint }) =>
      `<div class="lc-tape lc-tape-${tape.group}" aria-hidden="true" style="grid-area:${tape.area};` +
      `--lc-tilt:${tape.angle}deg;background:${paint.tape};color:${paint.tapeText};font-family:${escapeHtml(HAND_FONT)}">` +
      `${tapeEnd("left", paint.tape)}${escapeHtml(GROUP_LABELS[tape.group])}${tapeEnd("right", paint.tape)}</div>`,
  ).join("");
}

/** A torn tape end: a small zigzag, 4px deep, overlapping the tape by 1px. */
function tapeEnd(side: "left" | "right", fill = "none"): string {
  return (
    `<svg class="lc-tape-end is-${side}" viewBox="0 0 5 4" preserveAspectRatio="none">` +
    `<path d="M5 0H0L4 1 0 2 4 3 0 4H5z" fill="${fill}"/></svg>`
  );
}

function tapesSvg(layout: CanvasLayout, paintFor: (group: keyof typeof GROUP_LABELS) => SlotPaint, measure: MeasureText): string[] {
  const at = Object.fromEntries(layout.boxes.map((box) => [box.key, box]));
  const centers: Record<keyof typeof GROUP_LABELS, [number, number]> = {
    product: [(at.problem.x + at.problem.w + at.solution.x) / 2, at.problem.y],
    value: [at.unique_value_proposition.x + at.unique_value_proposition.w / 2, at.problem.y],
    market: [(at.unfair_advantage.x + at.unfair_advantage.w + at.customer_segments.x) / 2, at.problem.y],
    economics: [layout.width / 2, at.cost_structure.y + at.cost_structure.h],
  };
  const font = escapeXml(HAND_FONT);
  return TAPES.flatMap((tape) => {
    const label = GROUP_LABELS[tape.group];
    const paint = paintFor(tape.group);
    const [cx, cy] = centers[tape.group];
    const w = measure(label, `16px ${HAND_FONT}`) * 1.1 + 28;
    const h = 24;
    const x0 = -w / 2;
    const x1 = w / 2;
    // Torn ends: a small zigzag on each side.
    const left = [0, 1, 2, 3, 4].map((i) => `${x0 + (i % 2 ? 3 : 0)},${-h / 2 + (i * h) / 4}`);
    const right = [4, 3, 2, 1, 0].map((i) => `${x1 - (i % 2 ? 3 : 0)},${-h / 2 + (i * h) / 4}`);
    return [
      `<g transform="translate(${cx} ${cy}) rotate(${tape.angle})">` +
        `<polygon points="${[...left, ...right].join(" ")}" fill="${escapeXml(paint.tape ?? "#f3e7b0")}" fill-opacity="0.94"/>` +
        `<text x="0" y="5.5" text-anchor="middle" fill="${escapeXml(paint.tapeText ?? "#3a3526")}" font-size="16" font-family="${font}">${escapeXml(label)}</text>` +
        `</g>`,
    ];
  });
}

/** A box drawn by hand: a wobbly fill, then each side as its own pen stroke, gone over twice. */
function sketchBox(x: number, y: number, w: number, h: number, paint: SlotPaint, width: number, seed: string): string[] {
  const r = rng(seed);
  const j = () => (r() - 0.5) * 2.4;
  const fill = `M${x + j()},${y + j()} L${x + w + j()},${y + j()} L${x + w + j()},${y + h + j()} L${x + j()},${y + h + j()} Z`;
  const stroke = escapeXml(paint.stroke ?? "#2a2925");
  const sides: [number, number, number, number][] = [
    [x - 2, y, x + w + 2, y],
    [x + w, y - 2, x + w, y + h + 2],
    [x + w + 2, y + h, x - 2, y + h],
    [x, y + h + 2, x, y - 2],
  ];
  const pen = sides.map(([ax, ay, bx, by]) => wobblyLine(ax + j(), ay + j(), bx + j(), by + j(), r)).join(" ");
  const again = sides.map(([ax, ay, bx, by]) => wobblyLine(ax + j(), ay + j(), bx + j(), by + j(), r)).join(" ");
  return [
    `<path d="${fill}" fill="${escapeXml(paint.fill)}"/>`,
    `<path d="${pen}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"/>`,
    `<path d="${again}" fill="none" stroke="${stroke}" stroke-width="${width * 0.5}" stroke-opacity="0.45" stroke-linecap="round"/>`,
  ];
}

/** A line with a gentle bow, as a pen would draw it. */
function wobblyLine(ax: number, ay: number, bx: number, by: number, r: () => number): string {
  const len = Math.hypot(bx - ax, by - ay) || 1;
  const bow = (r() - 0.5) * Math.min(4, len / 40);
  const nx = -(by - ay) / len;
  const ny = (bx - ax) / len;
  const mx = (ax + bx) / 2 + nx * bow;
  const my = (ay + by) / 2 + ny * bow;
  const f = (n: number) => Math.round(n * 10) / 10;
  return `M${f(ax)},${f(ay)} Q${f(mx)},${f(my)} ${f(bx)},${f(by)}`;
}

/** A small deterministic generator, so the same canvas always wobbles the same way. */
function rng(seed: string): () => number {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function titleSvg(
  doc: LeanCanvasDoc,
  look: SkinLook,
  surface: ReturnType<typeof skinSurface>,
  fontFamily: string,
  measure: MeasureText,
  width: number,
): string[] {
  const { main, meta } = titleParts(doc);
  const parts: string[] = [];
  const cards = look.frame === "cards";
  const titleY = Math.round(look.titleH / 2 + look.titleSize * 0.35 + (cards ? look.gridPad / 2 : 0));
  let x = cards ? look.gridPad + 2 : 14;
  if (main) {
    parts.push(
      `<text x="${x}" y="${titleY}" fill="${escapeXml(surface.titleText)}" font-size="${look.titleSize}" font-weight="${look.titleWeight}" letter-spacing="${look.titleSize >= 18 ? -0.3 : 0}" font-family="${escapeXml(fontFamily)}">${escapeXml(main)}</text>`,
    );
    x += measure(main, `${look.titleWeight} ${look.titleSize}px ${fontFamily}`) * (look.titleWeight >= 700 ? 1.08 : 1) + 12;
  }
  if (meta) {
    parts.push(
      `<text x="${x}" y="${titleY}" fill="${escapeXml(surface.titleMeta)}" font-size="12" font-family="${escapeXml(fontFamily)}">${escapeXml(meta)}</text>`,
    );
  }
  if (look.hand) {
    // A pen line under the title, across the sheet.
    const y = titleY + 9;
    parts.push(
      `<path d="${wobblyLine(look.gridPad, y, width - look.gridPad, y + 1, rng("title"))}" fill="none" stroke="${escapeXml(surface.titleText)}" stroke-width="1.6" stroke-linecap="round"/>`,
    );
  }
  return parts;
}

function titleParts(doc: LeanCanvasDoc): { main: string; meta: string } {
  return {
    main: doc.title ?? "",
    meta: [doc.version, doc.date].filter(Boolean).join(" · "),
  };
}

function frameLines(layout: CanvasLayout, look: SkinLook, border: string): string[] {
  const stroke = escapeXml(border);
  const parts: string[] = [];
  parts.push(
    `<rect x="${look.frameWidth / 2}" y="${look.frameWidth / 2}" width="${layout.width - look.frameWidth}" height="${layout.height - look.frameWidth}" rx="${look.radius}" fill="none" stroke="${stroke}" stroke-width="${look.frameWidth}"/>`,
  );
  const byKey = Object.fromEntries(layout.boxes.map((box) => [box.key, box]));
  const problem = byKey.problem;
  const solution = byKey.solution;
  const metrics = byKey.key_metrics;
  const uvp = byKey.unique_value_proposition;
  const unfair = byKey.unfair_advantage;
  const channels = byKey.channels;
  const customers = byKey.customer_segments;
  const cost = byKey.cost_structure;
  if (layout.titleH > 0) {
    if (look.titleRule > 0) {
      parts.push(line(0, layout.titleH, layout.width, layout.titleH, stroke, look.titleRule));
    }
  }
  parts.push(line(problem.x + problem.w, problem.y, problem.x + problem.w, problem.y + problem.h, stroke, look.lineWidth));
  parts.push(line(solution.x + solution.w, solution.y, solution.x + solution.w, solution.y + solution.h + metrics.h, stroke, look.lineWidth));
  parts.push(line(uvp.x + uvp.w, uvp.y, uvp.x + uvp.w, uvp.y + uvp.h, stroke, look.lineWidth));
  parts.push(line(unfair.x + unfair.w, unfair.y, unfair.x + unfair.w, unfair.y + unfair.h + channels.h, stroke, look.lineWidth));
  parts.push(line(solution.x, solution.y + solution.h, uvp.x, solution.y + solution.h, stroke, look.lineWidth));
  parts.push(line(unfair.x, unfair.y + unfair.h, customers.x, unfair.y + unfair.h, stroke, look.lineWidth));
  parts.push(line(0, cost.y, layout.width, cost.y, stroke, look.lineWidth));
  parts.push(line(cost.x + cost.w, cost.y, cost.x + cost.w, cost.y + cost.h, stroke, look.lineWidth));
  return parts;
}

function line(x1: number, y1: number, x2: number, y2: number, stroke: string, width: number): string {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}"/>`;
}

function slotBody(doc: LeanCanvasDoc, key: SlotKey, accent: string, muted: string, risk: string, doodle?: SlotPaint): string {
  const slot = doc.slots[key];
  const items = itemsHtml(slot.items, accent, muted, risk);
  const list = items ? `<ul${listClass(slot.items)}>${items}</ul>` : `<p class="lc-empty"> </p>`;
  const sub = slot.sub
    ? `<div class="lc-sub lc-sub-${slot.sub.key}" style="border-color:${muted}">` +
      `<div class="lc-sk" style="color:${doodle ? doodle.headerText : muted}">${escapeHtml(SUB_LABELS[slot.sub.key])}` +
      `${doodle?.doodle ? doodleHtml(slot.sub.key, doodle.headerText, doodle.doodle, 20) : ""}</div>` +
      `<ul${listClass(slot.sub.items)}>${itemsHtml(slot.sub.items, accent, muted, risk)}</ul></div>`
    : "";
  return list + sub;
}

function listClass(items: CanvasItem[]): string {
  return itemIndent(items) > 0 ? ` class="has-bullets"` : "";
}

/** How an item's status and risk show: testing leans, invalidated is struck out, high risk is in the warning color. */
interface ItemPaint {
  italic: boolean;
  strike: boolean;
  /** Text color, when it differs from the box's body color. */
  color?: string;
  parts: MetaPart[];
  /** Color and weight of each status / risk symbol. */
  partColor(part: MetaPart): string;
  partBold(part: MetaPart): boolean;
}

export function itemPaint(item: CanvasItem, accent: string, muted: string, risk: string): ItemPaint {
  const level = item.risk?.trim().toLowerCase();
  const dropped = item.status === "invalidated";
  const high = level === "high" && !dropped;
  const warn = (high || level === "medium") && !dropped;
  return {
    italic: item.status === "testing",
    strike: dropped,
    color: dropped ? muted : high ? risk : undefined,
    parts: metaParts(item.status, item.risk),
    partColor: (part) =>
      part.kind === "risk" ? (warn ? risk : muted) : part.value === "validated" ? accent : muted,
    // Symbols are thin at body size, so they are all set in bold.
    partBold: () => true,
  };
}

function itemsHtml(items: CanvasItem[], accent: string, muted: string, risk: string): string {
  return items
    .map((item) => {
      const paint = itemPaint(item, accent, muted, risk);
      const marks = paint.parts.map((part) => {
        // Symbol glyphs rarely have a bold face, so a hairline outline in the same color thickens them.
        const style = `color:${paint.partColor(part)}${paint.partBold(part) ? ";font-weight:700;-webkit-text-stroke:0.5px currentColor" : ""}`;
        const label = `${part.kind}: ${part.value}`;
        return `<span class="lc-flag" style="${style}" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}">${escapeHtml(part.mark)}</span>`;
      });
      const suffix = marks.length ? ` <span class="lc-meta">${marks.join(" ")}</span>` : "";
      const style = [
        paint.italic ? "font-style:italic" : "",
        paint.color ? `color:${paint.color}` : "",
      ].filter(Boolean);
      const attr = style.length ? ` style="${style.join(";")}"` : "";
      const text = richHtml(item.text, accent);
      return `<li${attr}>${paint.strike ? `<s>${text}</s>` : text}${suffix}</li>`;
    })
    .join("");
}

function richHtml(raw: string, accent: string): string {
  const rich = parseInline(raw);
  return lineSpans(rich, 0, rich.text.length)
    .map((span) => htmlSpan(span, accent))
    .join("")
    .replace(/\n/g, "<br>");
}

function htmlSpan(span: Span, accent: string): string {
  let html = escapeHtml(span.text);
  if (span.bold) html = `<strong>${html}</strong>`;
  if (span.underline) html = `<u>${html}</u>`;
  if (span.strike) html = `<s>${html}</s>`;
  if (span.href) {
    html = `<a class="lc-link" data-href="${escapeHtml(span.href)}" href="${escapeHtml(span.href)}" style="color:${accent}">${html}</a>`;
  }
  return html;
}

interface ItemLine {
  svg: string;
  indent: number;
  /** Color of the bullet before an item's first line; "body" is the box's own text color. */
  bullet?: string;
}

function itemLines(
  items: CanvasItem[],
  boxWidth: number,
  measure: MeasureText,
  font: string,
  accent: string,
  muted: string,
  risk: string,
): ItemLine[] {
  const indent = itemIndent(items);
  const width = boxWidth - indent;
  const lines: ItemLine[] = [];
  for (const item of items) {
    const rich = parseInline(item.text);
    const meta = itemMeta(item.status, item.risk);
    const paint = itemPaint(item, accent, muted, risk);
    wrapItemLines(rich.text, meta, width, measure, font).forEach((line, i) => {
      const bullet = indent > 0 && i === 0 ? (paint.color ?? "body") : undefined;
      lines.push({ svg: svgLine(line, rich, accent, paint, meta), indent, bullet });
    });
  }
  return lines;
}

function svgLine(
  line: string,
  rich: ReturnType<typeof parseInline>,
  accent: string,
  paint: ItemPaint,
  meta = "",
): string {
  const metaText = meta.trim();
  const marks = () =>
    paint.parts
      .map((part) => {
        const color = escapeXml(paint.partColor(part));
        const bold = paint.partBold(part) ? ` font-weight="700" stroke="${color}" stroke-width="0.5"` : "";
        return `<tspan fill="${color}"${bold}>${escapeXml(part.mark)}</tspan>`;
      })
      .join(" ");
  if (meta && line.endsWith(meta)) {
    const body = line.slice(0, line.length - meta.length);
    return `${bodySpan(paintBody(body, rich, accent), paint)} ${marks()}`;
  }
  if (metaText && line === metaText) return marks();
  if (metaText && rich.text.indexOf(line) < 0 && metaText.includes(line)) {
    return `<tspan fill="${escapeXml(paint.partColor(paint.parts[0]))}">${escapeXml(line)}</tspan>`;
  }
  return bodySpan(paintBody(line, rich, accent), paint);
}

function bodySpan(inner: string, paint: ItemPaint): string {
  const attrs = [
    paint.italic ? `font-style="italic"` : "",
    paint.strike ? `text-decoration="line-through"` : "",
    paint.color ? `fill="${escapeXml(paint.color)}"` : "",
  ].filter(Boolean);
  return attrs.length && inner ? `<tspan ${attrs.join(" ")}>${inner}</tspan>` : inner;
}

function paintBody(body: string, rich: ReturnType<typeof parseInline>, accent: string): string {
  const idx = rich.text.indexOf(body);
  if (idx < 0) return escapeXml(body);
  return lineSpans(rich, idx, idx + body.length)
    .map((span) => svgSpan(span, accent))
    .join("");
}

function svgSpan(span: Span, accent: string): string {
  const attrs: string[] = [];
  if (span.href) {
    attrs.push(`class="lc-link"`);
    attrs.push(`data-href="${escapeXml(span.href)}"`);
    attrs.push(`fill="${escapeXml(accent)}"`);
  }
  if (span.bold) attrs.push(`font-weight="700"`);
  const deco = [span.underline || span.href ? "underline" : "", span.strike ? "line-through" : ""].filter(Boolean).join(" ");
  if (deco) attrs.push(`text-decoration="${deco}"`);
  const text = escapeXml(span.text);
  return attrs.length ? `<tspan ${attrs.join(" ")}>${text}</tspan>` : text;
}

function gridArea(key: SlotKey): string {
  switch (key) {
    case "problem":
      return "1 / 1 / 3 / 2";
    case "solution":
      return "1 / 2 / 2 / 3";
    case "key_metrics":
      return "2 / 2 / 3 / 3";
    case "unique_value_proposition":
      return "1 / 3 / 3 / 5";
    case "unfair_advantage":
      return "1 / 5 / 2 / 6";
    case "channels":
      return "2 / 5 / 3 / 6";
    case "customer_segments":
      return "1 / 6 / 3 / 7";
    case "cost_structure":
      return "3 / 1 / 4 / 4";
    case "revenue_streams":
      return "3 / 4 / 4 / 7";
  }
}

export function defaultLayout(doc: LeanCanvasDoc, measure: MeasureText, fontFamily: string, width?: number): CanvasLayout {
  return layoutCanvas(doc, measure, fontFamily, width);
}
