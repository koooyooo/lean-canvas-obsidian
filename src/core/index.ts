import { parseLeanCanvas } from "./parse";
import { layoutCanvas } from "./layout";
import { renderHtml, renderSvg } from "./render";
import { resolveSkin, resolveTheme, skinFont, skinLook } from "./skin";
import { EDITION, skinsFor, type Edition } from "./edition";
import type { CornerName, Diagnostic, LeanCanvasDoc, MeasureText, ModeName, SkinName, Theme } from "./types";
import type { Lang } from "./i18n";

export * from "./types";
export { parseLeanCanvas, quoteLeadingWikiLinks, quoteRiskyScalars } from "./parse";
export { layoutCanvas, itemMeta, metaParts, RISK_MARKS, STATUS_MARKS, wrapItemLines, wrapLines } from "./layout";
export { parseWikiLinks, parseInline, lineSpans } from "./links";
export { leanCanvasTemplate, toLang, SLOT_LABELS, type Lang } from "./i18n";
export { LIGHT_THEME, DARK_THEME, resolveTheme, resolveSkin, slotPaint, applyCorner, skinSurface, skinLook, skinFont } from "./skin";
export { renderHtml, renderSvg } from "./render";
export { EDITION, EDITIONS, SKIN_EDITIONS, skinsFor, toEdition, type Edition } from "./edition";

export const approxMeasure: MeasureText = (text, font) => {
  const size = Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 14);
  let w = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    w += c <= 0xff || (c >= 0xff61 && c <= 0xff9f) ? 0.6 : 1;
  }
  return w * size;
};

export interface RenderOptions {
  lang?: Lang;
  theme: Theme;
  defaultSkin?: SkinName;
  defaultMode?: ModeName;
  /** Corner shape when the block does not name one. Default: auto (the skin's own). */
  defaultCorner?: CornerName;
  skin?: SkinName;
  mode?: ModeName;
  width?: number;
  measure?: MeasureText;
  /** Which skins may be drawn. Default: the edition this bundle was built as. */
  edition?: Edition;
}

export interface RenderResult {
  html?: string;
  svg?: string;
  width: number;
  height: number;
  skin: SkinName;
  mode: ModeName;
  corner: CornerName;
  doc?: LeanCanvasDoc;
  diagnostics: Diagnostic[];
}

export function renderLeanCanvas(source: string, opts: RenderOptions): RenderResult {
  const skins = skinsFor(opts.edition ?? EDITION);
  const { doc, diagnostics } = parseLeanCanvas(source, opts.lang ?? "en", skins);
  const skin = resolveSkin(opts.skin ?? doc?.skin, opts.defaultSkin ?? "note", skins);
  const mode = opts.mode ?? doc?.mode ?? opts.defaultMode ?? "auto";
  const corner = doc?.corner ?? opts.defaultCorner ?? "auto";
  if (!doc) return { width: 0, height: 0, skin, mode, corner, diagnostics };
  const theme = resolveTheme(mode, opts.theme);
  const measure = opts.measure ?? approxMeasure;
  const look = skinLook(skin, corner);
  const layout = layoutCanvas(doc, measure, skinFont(skin, theme), opts.width ?? 960, look);
  return {
    html: renderHtml(doc, layout, skin, theme, corner),
    svg: renderSvg(doc, layout, skin, theme, measure, corner),
    width: layout.width,
    height: layout.height,
    skin,
    mode,
    corner,
    doc,
    diagnostics,
  };
}
