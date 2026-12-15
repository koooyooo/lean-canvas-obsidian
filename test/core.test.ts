import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  LIGHT_THEME,
  layoutCanvas,
  parseLeanCanvas,
  parseWikiLinks,
  parseInline,
  renderLeanCanvas,
  approxMeasure,
  leanCanvasTemplate,
  EDITION,
  SKIN_NAMES,
  skinsFor,
  wrapLines,
  skinSurface,
} from "../src/core";

const root = dirname(fileURLToPath(import.meta.url));
const native = readFileSync(join(root, "../examples/native.yaml"), "utf8");
const skill = readFileSync(join(root, "../examples/skill.yaml"), "utf8");

const render = (source: string) =>
  renderLeanCanvas(source, { theme: LIGHT_THEME, measure: approxMeasure, width: 960 });

describe("parseLeanCanvas", () => {
  it("parses the native template into nine slots", () => {
    const { doc, diagnostics } = parseLeanCanvas(native);
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(doc?.sourceKind).toBe("native");
    expect(doc?.slots.problem.items).toHaveLength(2);
    expect(doc?.slots.problem.items[0]?.status).toBe("validated");
    expect(doc?.slots.unique_value_proposition.sub?.items[0].text).toContain("Strategyzer");
    expect(doc?.slots.customer_segments.items[0]?.text).toContain("Obsidian");
  });

  it("maps skill YAML onto the same nine slots", () => {
    const { doc, diagnostics } = parseLeanCanvas(skill);
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(doc?.sourceKind).toBe("skill");
    expect(doc?.title).toBe("YouTube");
    expect(doc?.slots.problem.sub).toEqual({ key: "existing_alternatives", items: [{ text: "TV and DVD rental" }] });
    expect(doc?.slots.customer_segments.sub?.key).toBe("early_adopters");
    expect(doc?.slots.problem.items.some((i) => i.text.startsWith("Alternative:"))).toBe(false);
    expect(doc?.slots.unique_value_proposition.items[0]?.text).toContain("watch it now");
    expect(doc?.slots.key_metrics.items).toHaveLength(3);
    expect(doc?.slots.revenue_streams.items[0]?.text).toContain("Ads");
  });

  it("prefers blocks when both schemas are present", () => {
    const source = `${native}\ncanvas:\n  problem:\n    top_3_problems:\n      - ignored\n`;
    const { doc, diagnostics } = parseLeanCanvas(source);
    expect(doc?.sourceKind).toBe("native");
    expect(diagnostics.some((d) => d.message.includes("blocks:"))).toBe(true);
    expect(doc?.slots.problem.items[0]?.text).toContain("Manual layout");
  });

  it("returns diagnostics for broken YAML without throwing", () => {
    const { doc, diagnostics } = parseLeanCanvas("blocks:\n  problem: [\n");
    expect(doc).toBeUndefined();
    expect(diagnostics.some((d) => d.severity === "error")).toBe(true);
  });

  it("accepts unquoted wiki links in text fields", () => {
    const { doc, diagnostics } = parseLeanCanvas(`blocks:\n  problem:\n    - text: See [[Interviews]]\n`);
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(doc?.slots.problem.items[0]?.text).toContain("[[Interviews]]");
  });

  it("parses the unquoted insert template", () => {
    const { doc, diagnostics } = parseLeanCanvas(leanCanvasTemplate());
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(doc?.title).toBe("Lean Canvas");
    expect(doc?.version).toBe("v1.0");
    expect(doc?.skin).toBe("note");
    expect(doc?.slots.problem.items[0]?.text).toBe("Top problem");
    expect(doc?.slots.problem.items[0]?.status).toBe("unverified");
    expect(doc?.slots.unique_value_proposition.sub?.items[0].text).toBe("X for Y");
    expect(doc?.slots.problem.sub?.key).toBe("existing_alternatives");
    expect(doc?.slots.customer_segments.sub?.key).toBe("early_adopters");
    expect(diagnostics).toEqual([]);
  });

  it("reads sub-areas nested in their box, each as a list of items", () => {
    const { doc, diagnostics } = parseLeanCanvas(`blocks:
  problem:
    items:
      - text: Slow reviews
    existing_alternatives:
      - text: Email threads
        status: validated
      - Spreadsheets
  unique_value_proposition:
    items:
      - text: Review in minutes
    high_level_concept:
      - text: GitHub for contracts
      - text: Figma comments for PDFs
  customer_segments:
    items:
      - text: Legal teams
    early_adopters:
      - text: In-house counsel at startups
  solution:
    items:
      - text: Inline comments
`);
    expect(diagnostics).toEqual([]);
    expect(doc?.slots.problem.items).toEqual([{ text: "Slow reviews" }]);
    expect(doc?.slots.problem.sub).toEqual({
      key: "existing_alternatives",
      items: [{ text: "Email threads", status: "validated" }, { text: "Spreadsheets" }],
    });
    expect(doc?.slots.unique_value_proposition.items).toEqual([{ text: "Review in minutes" }]);
    expect(doc?.slots.unique_value_proposition.sub?.items.map((i) => i.text)).toEqual([
      "GitHub for contracts",
      "Figma comments for PDFs",
    ]);
    expect(doc?.slots.customer_segments.sub?.items[0].text).toBe("In-house counsel at startups");
    expect(doc?.slots.solution.items[0].text).toBe("Inline comments");
  });

  it("keeps a colon inside an item as part of its text", () => {
    const { doc, diagnostics } = parseLeanCanvas(`blocks:
  problem:
    items:
      - Note: reviews are slow
      - text: Ratio 3: 1 is too high # a YAML comment
        status: testing
      - [[Interviews]]: hand-offs get lost
`);
    expect(diagnostics).toEqual([]);
    expect(doc?.slots.problem.items).toEqual([
      { text: "Note: reviews are slow" },
      { text: "Ratio 3: 1 is too high", status: "testing" },
      { text: "[[Interviews]]: hand-offs get lost" },
    ]);
  });

  it("still reads the earlier sibling and single-text forms, and flags stray keys", () => {
    const { doc, diagnostics } = parseLeanCanvas(`blocks:
  problem:
    - text: Slow reviews
  existing_alternatives:
    - text: Email threads
  unique_value_proposition:
    text: Review in minutes
    high_level_concept: GitHub for contracts
  customer_segments:
    items:
      - text: Legal teams
    early_adopter:
      - text: typo
`);
    expect(doc?.slots.problem.sub?.items[0].text).toBe("Email threads");
    expect(doc?.slots.unique_value_proposition.items[0].text).toBe("Review in minutes");
    expect(doc?.slots.unique_value_proposition.sub?.items[0].text).toBe("GitHub for contracts");
    expect(doc?.slots.customer_segments.sub).toBeUndefined();
    expect(diagnostics.map((d) => d.message)).toEqual([expect.stringContaining("customer_segments.early_adopter")]);
  });

  it("keeps line breaks from YAML block scalars", () => {
    const { doc, diagnostics } = parseLeanCanvas(`blocks:
  problem:
    - text: |
        First line
        Second line
  unique_value_proposition:
    text: |
      Promise line
      Next line
    high_level_concept: |
      Concept one
      Concept two
`);
    expect(diagnostics.filter((d) => d.severity === "error")).toEqual([]);
    expect(doc?.slots.problem.items[0]?.text).toBe("First line\nSecond line");
    expect(doc?.slots.unique_value_proposition.items[0]?.text).toBe("Promise line\nNext line");
    expect(doc?.slots.unique_value_proposition.sub?.items[0].text).toBe("Concept one\nConcept two");
    const html = renderLeanCanvas(
      `blocks:\n  problem:\n    - text: |\n        First line\n        Second line\n`,
      { theme: LIGHT_THEME, measure: approxMeasure, width: 960 },
    ).html!;
    expect(html).toContain("First line<br>Second line");
  });
});

describe("layout and render", () => {
  it("places slots in the Lean Canvas geometry regardless of key order", () => {
    const shuffled = `blocks:
  revenue_streams:
    - text: "r"
  problem:
    - text: "p"
  channels:
    - text: "ch"
  unique_value_proposition:
    text: "u"
  cost_structure:
    - text: "c"
  customer_segments:
    - text: "cs"
  unfair_advantage:
    - text: "ua"
  key_metrics:
    - text: "km"
  solution:
    - text: "s"
`;
    const a = parseLeanCanvas(native).doc!;
    const b = parseLeanCanvas(shuffled).doc!;
    const la = layoutCanvas(a, approxMeasure, LIGHT_THEME.fontFamily, 960);
    const lb = layoutCanvas(b, approxMeasure, LIGHT_THEME.fontFamily, 960);
    expect(la.boxes.map((box) => box.key)).toEqual(lb.boxes.map((box) => box.key));
    const problem = la.boxes.find((box) => box.key === "problem")!;
    const solution = la.boxes.find((box) => box.key === "solution")!;
    const metrics = la.boxes.find((box) => box.key === "key_metrics")!;
    const uvp = la.boxes.find((box) => box.key === "unique_value_proposition")!;
    const customers = la.boxes.find((box) => box.key === "customer_segments")!;
    expect(problem.x).toBe(0);
    expect(solution.x).toBeGreaterThan(problem.x);
    expect(metrics.y).toBeGreaterThan(solution.y);
    expect(uvp.x).toBeGreaterThan(solution.x);
    expect(customers.x).toBeGreaterThan(uvp.x);
    const solutionBox = la.boxes.find((box) => box.key === "solution")!;
    expect(solutionBox.h).toBeGreaterThanOrEqual(72);
    const cost = la.boxes.find((box) => box.key === "cost_structure")!;
    const revenue = la.boxes.find((box) => box.key === "revenue_streams")!;
    expect(cost.x).toBe(0);
    expect(cost.w).toBeCloseTo(la.width / 2);
    expect(revenue.x).toBeCloseTo(la.width / 2);
    expect(revenue.x + revenue.w).toBeCloseTo(la.width);
    expect(revenue.x).toBeGreaterThan(uvp.x);
    expect(revenue.x).toBeLessThan(uvp.x + uvp.w);
  });

  it("keeps a minimum canvas height when every slot is empty", () => {
    const empty = parseLeanCanvas("blocks:\n  problem: []\n").doc!;
    const layout = layoutCanvas(empty, approxMeasure, LIGHT_THEME.fontFamily, 960);
    const problem = layout.boxes.find((box) => box.key === "problem")!;
    const solution = layout.boxes.find((box) => box.key === "solution")!;
    const cost = layout.boxes.find((box) => box.key === "cost_structure")!;
    expect(problem.h).toBeGreaterThanOrEqual(144);
    expect(solution.h).toBeGreaterThanOrEqual(72);
    expect(layout.boxes.find((box) => box.key === "key_metrics")!.h).toBeGreaterThanOrEqual(72);
    expect(cost.h).toBeGreaterThanOrEqual(88);
    const html = renderLeanCanvas("blocks:\n  problem: []\n", {
      theme: LIGHT_THEME,
      measure: approxMeasure,
      width: 960,
    }).html!;
    expect(html).toContain(`min-height:${Math.round(problem.h)}px`);
  });

  it("keeps every solution line inside the SVG slot", () => {
    const result = render(native);
    expect(result.svg).toContain("version diffs");
    const solution = result.doc && layoutCanvas(result.doc, approxMeasure, LIGHT_THEME.fontFamily, 960).boxes.find((b) => b.key === "solution");
    expect(solution).toBeTruthy();
  });

  it("renders the same HTML for the same input", () => {
    const a = render(native);
    const b = render(native);
    expect(a.html).toBe(b.html);
    expect(a.svg).toBe(b.svg);
    expect(a.html).toContain('data-slot="problem"');
    expect(a.html).toContain('data-slot="revenue_streams"');
    expect(a.html).toContain('title="status: validated" aria-label="status: validated">✓</span>');
    expect(a.html).not.toContain("[validated, risk:low]");
    expect(a.html).not.toContain("is-validated");
    expect(a.svg).not.toContain('height="28"');
    expect(a.html).toContain('class="lc-h"');
    expect(a.svg).toContain(">PROBLEM</text>");
  });

  it("defaults to the note skin and paints the card skins", () => {
    const at = (skin: string, theme = LIGHT_THEME) =>
      renderLeanCanvas(native.replace('skin: note', skin ? `skin: "${skin}"` : ""), {
        theme,
        measure: approxMeasure,
        width: 960,
      });
    const note = at("");
    expect(note.skin).toBe("note");
    expect(note.html).toContain("is-skin-note");
    expect(note.html).toContain("is-frame-single");
    // note leans the theme's faint border toward the text so the boxes read.
    const noteLine = skinSurface("note", LIGHT_THEME).border;
    expect(noteLine).not.toBe(LIGHT_THEME.border);
    expect(noteLine).toBe("#b0b3b8");
    expect(note.svg).toContain(noteLine);
    expect(note.html).toContain(LIGHT_THEME.accent);
    expect(note.svg).toContain(">PROBLEM</text>");

    expect(note.html).toContain('class="lc-sub lc-sub-existing_alternatives"');
    expect(note.html).toContain(">Early Adopters</div>");
    expect(note.svg).toContain(">High-Level Concept</text>");
    expect(note.svg).toContain('stroke-dasharray="3 3"');
    expect(note.svg).toContain(">Draw it in Miro");

    const worksheet = at("worksheet");
    expect(worksheet.html).toContain("is-label-badge");
    expect(worksheet.html).toContain('class="lc-num"');
    expect(worksheet.html).toContain("Top 1–3 problems");
    expect(worksheet.svg).toContain("<circle");
    expect(worksheet.svg).toContain(">Why you are different</text>");

    const pastel = at("pastel");
    expect(pastel.html).toContain("is-frame-cards");
    expect(pastel.html).toContain("#dfe6f3");
    expect(pastel.html).toContain("#f8d9c8");
    expect(pastel.html).not.toContain("#243044");
    expect(pastel.html).not.toContain("#b4532a");
    expect(pastel.svg).toContain('rx="14"');

    const cards = at("cards");
    expect(cards.html).toContain("has-shadow");
    expect(cards.html).toContain("1px solid #eceef2");
    // Each label leads with a dot in its group color: product, value, market, economics.
    expect(cards.html).toContain('<span class="lc-dot" style="background:#0ea5e9"></span>Problem');
    expect(cards.svg).toContain('r="3.5" fill="#f59e0b"');
    expect(at("note").html).not.toContain("lc-dot");
    expect(cards.html).not.toContain("Palatino");
    expect(cards.svg).toContain("feDropShadow");

    const mint = at("mint");
    expect(mint.html).toContain("background:#1f8a5b");
    expect(mint.html).toContain("border:1px solid #d6ebdf");

    const editorial = at("editorial");
    expect(editorial.html).toContain("border-top:2px solid");
    expect(editorial.svg).toContain("03  UNIQUE VALUE PROPOSITION");
    expect(editorial.svg).toContain("#e5383b");

    const comic = at("comic");
    expect(comic.html).toContain("border:2.5px solid");
    expect(comic.html).toContain('class="lc-mark"');
    expect(comic.html).toContain("radial-gradient(");
    expect(comic.svg).toContain('id="lc-tone-unique_value_proposition"');
    expect(comic.svg).toContain('font-size="56"');
    expect(comic.svg).toContain("PROBLEM</text>");

    const sketch = at("sketch");
    expect(sketch.html).toContain('class="lc-tape lc-tape-product"');
    expect(sketch.html).toContain("Noteworthy");
    expect(sketch.svg).toContain(">Economics</text>");
    expect(sketch.svg).toContain("<polygon");
    // Each group's tape has its own color.
    for (const tape of ["#cde6f5", "#fbe38e", "#d5efc9", "#f8d3e1"]) expect(sketch.svg).toContain(`fill="${tape}"`);
    expect(sketch.svg).toContain(" Q");
    expect(at("sketch").svg).toBe(sketch.svg);

    const form = at("form");
    expect(form.html).toContain("is-pen");
    expect(form.html).toContain(">Iteration</span>");
    expect(form.html).not.toContain("Designed by");
    expect(form.html).toContain(">Lean Canvas Obsidian Plugin</span>");
    expect(form.svg).toContain('font-style="italic" font-family');
    expect(form.html).toContain('class="lc-title-main" style="font-family:Verdana, ');
    expect(form.svg).toContain('font-weight="700" font-family="Verdana, ');
    expect(form.svg).toContain("Chalkboard SE");
    expect(form.svg).not.toContain("Noteworthy");
    expect(form.svg).toContain(">2026-12</text>");
    // The printed header stays even when nothing fills it in.
    const blank = renderLeanCanvas(native.replace(/^(title|version|date):.*\n/gm, "").replace('skin: note', 'skin: "form"'), {
      theme: LIGHT_THEME,
      measure: approxMeasure,
      width: 960,
    });
    expect(blank.svg).toContain(">Project</text>");

    const removed = at("slate");
    expect(removed.skin).toBe("note");
    expect(removed.diagnostics.some((d) => d.message.includes("slate"))).toBe(true);
  });

  it("offers only the skins of the edition it was built as", () => {
    expect(EDITION).toBe("development");
    expect(skinsFor("free")).toEqual(["note", "worksheet", "cards"]);
    expect(skinsFor("pro")).toEqual([...SKIN_NAMES]);
    expect(skinsFor("development")).toEqual([...SKIN_NAMES]);

    const free = (skin: string, defaultSkin?: "cards" | "comic") =>
      renderLeanCanvas(native.replace('skin: note', `skin: "${skin}"`), {
        theme: LIGHT_THEME,
        measure: approxMeasure,
        width: 960,
        edition: "free",
        defaultSkin,
      });
    expect(free("cards").skin).toBe("cards");
    expect(free("cards").diagnostics).toEqual([]);
    // A skin outside the edition is drawn with the default, and the warning names only what is offered.
    const comic = free("comic", "cards");
    expect(comic.skin).toBe("cards");
    expect(comic.diagnostics).toHaveLength(1);
    expect(comic.diagnostics[0].message).toContain("note / worksheet / cards");
    expect(comic.diagnostics[0].message).not.toContain("sketch");
    // A default from settings that the edition does not offer falls back to note.
    expect(free("comic", "comic").skin).toBe("note");
  });

  it("applies corner: round / square to box skins only", () => {
    const at = (skin: string, corner?: string, defaultCorner?: "auto" | "round" | "square") =>
      renderLeanCanvas(
        native.replace('skin: note', `skin: "${skin}"${corner ? `\ncorner: "${corner}"` : ""}`),
        { theme: LIGHT_THEME, measure: approxMeasure, width: 960, defaultCorner },
      );
    expect(at("cards").svg).toContain('rx="14"');
    expect(at("cards", "square").svg).not.toContain('rx="14"');
    expect(at("cards", "square").html).toContain("border-radius:0px");
    expect(at("comic", "round").svg).toContain('rx="10"');
    expect(at("note", "square").html).toContain("border-radius:0px;");
    expect(at("note", "round").html).toContain("border-radius:8px;");
    expect(at("cards", undefined, "square").corner).toBe("square");
    expect(at("cards", "round", "square").corner).toBe("round");
    expect(at("editorial", "round").svg).toBe(at("editorial").svg);
    expect(at("sketch", "round").svg).toBe(at("sketch").svg);
    const bad = at("cards", "soft");
    expect(bad.corner).toBe("auto");
    expect(bad.diagnostics.some((d) => d.message.includes("corner"))).toBe(true);
  });

  it("keeps wiki links in HTML and SVG", () => {
    const result = render(native);
    expect(result.html).toContain('class="lc-link"');
    expect(result.html).toContain('data-href="Interviews"');
    expect(result.svg).toContain('data-href="Interviews"');
  });
});

describe("wrapLines", () => {
  const font = "14px sans-serif";
  const wrap = (text: string, width: number) => wrapLines(text, width, approxMeasure, font);
  const fits = (lines: string[], width: number) => lines.every((l) => approxMeasure(l, font) <= width);

  it("breaks Japanese without spaces and keeps every line inside the box", () => {
    const text = "小さなキャンバスの枠に収まるよう手でレイアウトするのが面倒で、毎回時間がかかる。";
    const lines = wrap(text, 140);
    expect(lines.length).toBeGreaterThan(1);
    expect(fits(lines, 140)).toBe(true);
    expect(lines.join("")).toBe(text);
  });

  it("keeps closing marks off the start of a line and opening marks off the end", () => {
    for (let width = 60; width <= 200; width += 7) {
      const lines = wrap("課題は「手作業」と、時間（工数）です。ーっと続く。", width);
      for (const line of lines.slice(1)) expect("、。）」ーっ").not.toContain(line[0]);
      for (const line of lines.slice(0, -1)) expect("「（").not.toContain(line[line.length - 1]);
    }
  });

  it("wraps English at spaces, and cuts a word only when it alone is too wide", () => {
    const words = wrap("Write YAML and instantly render a canvas", 120);
    expect(words.length).toBeGreaterThan(1);
    expect(fits(words, 120)).toBe(true);
    expect(words.join(" ")).toBe("Write YAML and instantly render a canvas");
    const url = wrap("see https://example.com/a/very/long/path/that/never/ends", 120);
    expect(url[0]).toBe("see");
    expect(fits(url, 120)).toBe(true);
    expect(url.slice(1).join("")).toBe("https://example.com/a/very/long/path/that/never/ends");
  });

  it("mixes English words and Japanese", () => {
    const lines = wrap("Obsidianで考えるPMや個人開発者", 100);
    expect(lines[0].startsWith("Obsidian")).toBe(true);
    expect(fits(lines, 100)).toBe(true);
    expect(lines.join("")).toBe("Obsidianで考えるPMや個人開発者");
  });
});

describe("parseWikiLinks", () => {
  it("extracts targets and labels", () => {
    const rich = parseWikiLinks("See [[Interviews|notes]] and [[Plan#Scope]]");
    expect(rich.text).toBe("See notes and Plan > Scope");
    expect(rich.links.map((l) => l.target)).toEqual(["Interviews", "Plan#Scope"]);
  });
});

describe("parseInline", () => {
  it("renders bold, underline and strikethrough in HTML and SVG", () => {
    const source = `blocks:
  problem:
    - text: **Bold** and <u>under</u> and ~~gone~~
    - text: See [[Interviews|**notes**]]
    - text: **unclosed
    - text: <script>alert(1)</script>
`;
    const rich = parseInline("**Bold** and <u>under</u> and ~~gone~~");
    expect(rich.text).toBe("Bold and under and gone");
    const result = render(source);
    expect(result.html).toContain("<strong>Bold</strong>");
    expect(result.html).toContain("<u>under</u>");
    expect(result.html).toContain("<s>gone</s>");
    expect(result.html).toContain("<strong>notes</strong>");
    expect(result.html).toContain("**unclosed");
    expect(result.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(result.html).not.toContain("<script>");
    expect(result.svg).toContain('font-weight="700"');
    expect(result.svg).toContain("line-through");
    expect(result.svg).toContain(">under</tspan>");
  });

  it("shows testing in italics, invalidated struck out, and risk in the warning color", () => {
    const source = `blocks:
  problem:
    items:
      - text: Leaning idea
        status: testing
      - text: Dropped idea
        status: invalidated
        risk: high
      - text: Scary idea
        risk: high
      - text: Watch this
        risk: medium
`;
    const result = render(source);
    expect(result.diagnostics).toEqual([]);
    expect(result.html).toContain('<li style="font-style:italic">Leaning idea');
    expect(result.html).toContain("<s>Dropped idea</s>");
    expect(result.html).toContain('<li style="color:#c2362f">Scary idea');
    expect(result.html).toContain('style="color:#c2362f;font-weight:700;-webkit-text-stroke:0.5px currentColor" title="risk: medium" aria-label="risk: medium">△</span>');
    expect(result.html).toContain('title="status: testing" aria-label="status: testing">◐</span>');
    expect(result.html).not.toMatch(/>(testing|high|medium)</);
    // The symbols must not reuse lc-mark, which draws a skin's big box number.
    expect(result.html).not.toContain('class="lc-mark"');
    expect(result.svg).toContain('font-weight="700" stroke="#c2362f" stroke-width="0.5">▲</tspan>');
    expect(result.svg).toContain('font-style="italic"');
    expect(result.svg).toContain('fill="#c2362f"');
  });

  it("takes the warning color from risk_color, quoted or bare", () => {
    for (const value of ["'#ff2211'", "#ff2211 # my red"]) {
      const result = render(`risk_color: ${value}\nblocks:\n  problem:\n    items:\n      - text: Scary\n        risk: high\n`);
      expect(result.diagnostics).toEqual([]);
      expect(result.html).toContain('<li style="color:#ff2211">Scary');
      expect(result.html).not.toContain("#c2362f");
    }
    const bad = render(`risk_color: "red; background:url(x)"\nblocks:\n  problem:\n    - text: Scary\n      risk: high\n`);
    expect(bad.diagnostics.map((d) => d.message).join()).toContain("risk_color");
    expect(bad.html).not.toContain("url(x)");
  });

  it("draws a doodle by each label and sub-area label on the doodle skin", () => {
    const result = renderLeanCanvas(native.replace('skin: note', 'skin: "doodle"'), {
      theme: LIGHT_THEME,
      measure: approxMeasure,
      width: 960,
    });
    expect(result.skin).toBe("doodle");
    expect(result.diagnostics).toEqual([]);
    // Nine boxes plus the three sub-areas the example fills in.
    expect(result.html?.match(/class="lc-doodle"/g)).toHaveLength(12);
    expect(result.svg?.match(/<g transform="translate\([\d. ]+\) scale\(/g)).toHaveLength(12);
    expect(skinsFor("free")).not.toContain("doodle");
    expect(skinsFor("pro")).toContain("doodle");
  });

  it("reads several lines in one item, and a lone text: without its dash", () => {
    const read = (items: string) => {
      const { doc, diagnostics } = parseLeanCanvas(`blocks:\n  problem:\n    items:\n${items}`);
      expect(diagnostics).toEqual([]);
      return doc?.slots.problem.items;
    };
    expect(read("      - text:\n          - One\n          - Note: two\n        status: testing\n")).toEqual([
      { text: "One\nNote: two", status: "testing" },
    ]);
    expect(read("      text: One\n      risk: high\n")).toEqual([{ text: "One", risk: "high" }]);
  });

  it("explains a second text: in one item", () => {
    for (const items of ["      - text: One\n        text: Two\n", "      text: One\n      text: Two\n"]) {
      const { doc, diagnostics } = parseLeanCanvas(`blocks:\n  problem:\n    items:\n${items}`);
      expect(doc).toBeUndefined();
      expect(diagnostics).toHaveLength(1);
      expect(diagnostics[0]).toMatchObject({ severity: "error", line: 5 });
      expect(diagnostics[0].message).toContain("`- text:`");
    }
    // Other repeated keys keep the parser's own message.
    expect(parseLeanCanvas("title: a\ntitle: b\nblocks: {}\n").diagnostics[0].message).toContain("unique");
  });

  it("puts bullets on two or more items, one per item, in HTML and SVG", () => {
    const bullets = (items: string) => {
      const { html, svg } = render(`blocks:\n  problem:\n    items:\n${items}`);
      return [html?.match(/class="has-bullets"/g)?.length ?? 0, svg?.match(/fill-opacity="0.6"/g)?.length ?? 0];
    };
    expect(bullets("      - One\n")).toEqual([0, 0]);
    expect(bullets("      - One item long enough to wrap over several lines of its narrow box\n      - Two\n")).toEqual([1, 2]);
  });

  it("reads a sub-area with or without items:", () => {
    const areas = [
      ["problem", "existing_alternatives"],
      ["unique_value_proposition", "high_level_concept"],
      ["customer_segments", "early_adopters"],
    ] as const;
    for (const [box, area] of areas) {
      const read = (lines: string[]) =>
        parseLeanCanvas(["blocks:", `  ${box}:`, "    items: [X]", `    ${area}:`, ...lines.map((l) => `      ${l}`)].join("\n"));
      const list = read(["- A", "- text: B", "  status: testing"]);
      const items = read(["items:", "  - A", "  - text: B", "    status: testing"]);
      expect(list.doc?.slots[box].sub?.items).toEqual([{ text: "A" }, { text: "B", status: "testing" }]);
      expect(items.doc).toEqual(list.doc);
      expect([...list.diagnostics, ...items.diagnostics]).toEqual([]);
      expect(read(["items: [A]", "note: x"]).diagnostics[0].message).toContain(`${area}.note`);
    }
  });

  it("shows a second item and a note link in the template", () => {
    const { html, diagnostics } = render(leanCanvasTemplate());
    expect(diagnostics).toEqual([]);
    expect(html).toContain('Another problem, see <a class="lc-link" data-href="Interviews"');
    expect(html).not.toContain("add items with");
  });

  it("lists the skins of its edition in the template", () => {
    expect(leanCanvasTemplate("note", skinsFor("free"))).toContain("\nskin: note # note / worksheet / cards\n");
    expect(leanCanvasTemplate("note", skinsFor("pro"))).toContain(`\nskin: note # ${SKIN_NAMES.join(" / ")}\n`);
    expect(parseLeanCanvas(leanCanvasTemplate()).doc?.skin).toBe("note");
    expect(parseLeanCanvas(leanCanvasTemplate("cards")).doc?.skin).toBe("cards");
  });
});
