export interface InlineLink {
  start: number;
  end: number;
  target: string;
}

export interface InlineMark {
  start: number;
  end: number;
  bold?: boolean;
  underline?: boolean;
  strike?: boolean;
}

export interface RichText {
  text: string;
  links: InlineLink[];
  marks: InlineMark[];
}

export interface Span {
  text: string;
  href?: string;
  bold?: boolean;
  underline?: boolean;
  strike?: boolean;
}

const WIKILINK = /!?\[\[([^[\]|\n]+?)(?:\|([^[\]\n]*))?\]\]/g;

export function parseWikiLinks(raw: string): Omit<RichText, "marks"> & { marks?: InlineMark[] } {
  const links: InlineLink[] = [];
  let text = "";
  let last = 0;
  for (const match of raw.matchAll(WIKILINK)) {
    const index = match.index ?? 0;
    text += raw.slice(last, index);
    const target = match[1].trim();
    const label = match[2]?.trim();
    const shown = label && label.length > 0 ? label : target.replace(/#/g, " > ");
    const start = text.length;
    text += shown;
    links.push({ start, end: text.length, target });
    last = index + match[0].length;
  }
  text += raw.slice(last);
  return { text, links };
}

/** Wiki links plus inline **bold**, ~~strike~~ and <u>underline</u>. Unclosed markers stay as text. */
export function parseInline(raw: string): RichText {
  const wiki = parseWikiLinks(raw);
  const marked = applyMarks(wiki.text);
  return {
    text: marked.text,
    marks: marked.marks,
    links: wiki.links.map((link) => ({
      target: link.target,
      start: marked.map[link.start] ?? marked.text.length,
      end: marked.map[link.end] ?? marked.text.length,
    })),
  };
}

export function lineSpans(rich: RichText, lineStart: number, lineEnd: number): Span[] {
  const cuts = new Set<number>([lineStart, lineEnd]);
  for (const link of rich.links) {
    if (link.end <= lineStart || link.start >= lineEnd) continue;
    cuts.add(Math.max(link.start, lineStart));
    cuts.add(Math.min(link.end, lineEnd));
  }
  for (const mark of rich.marks) {
    if (mark.end <= lineStart || mark.start >= lineEnd) continue;
    cuts.add(Math.max(mark.start, lineStart));
    cuts.add(Math.min(mark.end, lineEnd));
  }
  const points = [...cuts].sort((a, b) => a - b);
  const spans: Span[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const from = points[i];
    const to = points[i + 1];
    if (to <= from) continue;
    const mid = from;
    const link = rich.links.find((item) => item.start <= mid && mid < item.end);
    const active = rich.marks.filter((mark) => mark.start <= mid && mid < mark.end);
    spans.push({
      text: rich.text.slice(from, to),
      href: link?.target,
      bold: active.some((mark) => mark.bold),
      underline: active.some((mark) => mark.underline),
      strike: active.some((mark) => mark.strike),
    });
  }
  if (spans.length === 0) spans.push({ text: "" });
  return spans;
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function escapeXml(text: string): string {
  return escapeHtml(text).replace(/'/g, "&apos;");
}

function applyMarks(input: string): { text: string; marks: InlineMark[]; map: number[] } {
  const marks: InlineMark[] = [];
  const map = Array.from({ length: input.length + 1 }, () => 0);
  let out = "";
  let i = 0;
  while (i < input.length) {
    const wrapped =
      takeWrap(input, i, "**", "**", { bold: true }) ??
      takeWrap(input, i, "~~", "~~", { strike: true }) ??
      takeUnderline(input, i);
    if (!wrapped) {
      map[i] = out.length;
      out += input[i];
      i += 1;
      continue;
    }
    for (let k = i; k < i + wrapped.open.length; k++) map[k] = out.length;
    const inner = applyMarks(wrapped.inner);
    const start = out.length;
    for (let k = 0; k < inner.map.length; k++) map[i + wrapped.open.length + k] = start + inner.map[k];
    out += inner.text;
    marks.push({ start, end: out.length, ...wrapped.mark });
    for (const mark of inner.marks) {
      marks.push({ ...mark, start: start + mark.start, end: start + mark.end });
    }
    const closeAt = i + wrapped.open.length + wrapped.inner.length;
    for (let k = closeAt; k < closeAt + wrapped.close.length; k++) map[k] = out.length;
    i = closeAt + wrapped.close.length;
  }
  map[input.length] = out.length;
  return { text: out, marks, map };
}

function takeWrap(
  input: string,
  i: number,
  open: string,
  close: string,
  mark: Pick<InlineMark, "bold" | "strike">,
): { open: string; close: string; inner: string; mark: Pick<InlineMark, "bold" | "strike"> } | undefined {
  if (!input.startsWith(open, i)) return undefined;
  const from = i + open.length;
  const closeAt = input.indexOf(close, from);
  if (closeAt < 0 || closeAt === from) return undefined;
  return { open, close, inner: input.slice(from, closeAt), mark };
}

function takeUnderline(
  input: string,
  i: number,
): { open: string; close: string; inner: string; mark: Pick<InlineMark, "underline"> } | undefined {
  if (input.slice(i, i + 3).toLowerCase() !== "<u>") return undefined;
  const from = i + 3;
  const closeAt = input.toLowerCase().indexOf("</u>", from);
  if (closeAt < 0 || closeAt === from) return undefined;
  return { open: input.slice(i, i + 3), close: input.slice(closeAt, closeAt + 4), inner: input.slice(from, closeAt), mark: { underline: true } };
}
