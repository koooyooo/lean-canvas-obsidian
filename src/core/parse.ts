import { LineCounter, parseDocument } from "yaml";
import { parseMessages, type Lang } from "./i18n";
import { normalizeYaml, yamlNodeToJs } from "./normalize";
import { EDITION, skinsFor } from "./edition";
import type { Diagnostic, ParseResult, SkinName } from "./types";

export function parseLeanCanvas(
  source: string,
  lang: Lang = "en",
  skins: readonly SkinName[] = skinsFor(EDITION),
): ParseResult {
  const t = parseMessages(lang);
  const diagnostics: Diagnostic[] = [];
  const lineCounter = new LineCounter();
  const yamlDoc = parseDocument(quoteRiskyScalars(quoteLeadingWikiLinks(source)), { lineCounter, prettyErrors: false });

  if (yamlDoc.errors.length > 0) {
    const lines = source.split(/\r?\n/);
    const raw: Diagnostic[] = yamlDoc.errors.map((err) => {
      const line = lineCounter.linePos(err.pos[0]).line;
      const secondText = err.code === "DUPLICATE_KEY" && /^\s*text\s*:/.test(lines[line - 1] ?? "");
      return { severity: "error", message: secondText ? t.secondText : t.yamlSyntax(firstLine(err.message)), line };
    });
    diagnostics.push(...explainYamlErrors(source, raw, t));
    return { diagnostics };
  }

  if (yamlDoc.contents === null) {
    diagnostics.push({ severity: "error", message: t.empty });
    return { diagnostics };
  }

  const data = yamlNodeToJs(yamlDoc.contents);
  const doc = normalizeYaml(data, diagnostics, t, skins);
  if (!doc) return { diagnostics };
  return { doc, diagnostics };
}

/** YAML treats a leading `*` as an alias, so unquoted `**bold**` would fail to parse. */
export function quoteRiskyScalars(source: string): string {
  const quote = (value: string) => `'${value.replace(/'/g, "''")}'`;
  const field = source.replace(
    /^([ \t]*(?:- +)?(?:text|headline|high_level_concept|defensibility|acquisition|activation|retention|monetization_model|pricing|lifetime_value_estimate):[ \t]+)(?!["'|])([*&!].*)$/gm,
    (_, head: string, value: string) => `${head}${quote(value)}`,
  );
  // `text: Note: more` is a nested mapping to YAML; a text value is always one string, so quote it.
  const colon = field.replace(
    /^([ \t]*(?:- +)?(?:text|headline|high_level_concept):[ \t]+)(?!["'|>#])(.*?:[ \t].*?)([ \t]+#.*)?[ \t]*$/gm,
    (_, head: string, value: string, comment = "") => `${head}${quote(value)}${comment}`,
  );
  // `risk_color: #d9480f` would be a YAML comment, so quote a bare hex color.
  const color = colon.replace(
    /^(risk_color:[ \t]+)(#[0-9A-Fa-f]{3,8})([ \t]+#.*)?[ \t]*$/gm,
    (_, head: string, value: string, comment = "") => `${head}${quote(value)}${comment}`,
  );
  return color.replace(/^([ \t]*- +)(?!["'|])([*&!].*)$/gm, (_, head: string, value: string) => `${head}${quote(value)}`);
}

export function quoteLeadingWikiLinks(source: string): string {
  const quotedField = source.replace(
    /^([ \t]*(?:- +)?(?:text|headline|high_level_concept|defensibility|acquisition|activation|retention|monetization_model|pricing|lifetime_value_estimate):[ \t]+)(!?\[\[.*?)[ \t]*$/gm,
    (_, head: string, value: string) => `${head}'${value.replace(/'/g, "''")}'`,
  );
  return quotedField.replace(
    /^([ \t]*- +)(!?\[\[.*?)[ \t]*$/gm,
    (_, head: string, value: string) => `${head}'${value.replace(/'/g, "''")}'`,
  );
}

export function explainYamlErrors(
  source: string,
  raw: Diagnostic[],
  t = parseMessages(),
): Diagnostic[] {
  const lines = source.split(/\r?\n/);
  const tabLines = lines.flatMap((l, i) => (/^[ \t]*\t/.test(l) && l.trim() !== "" ? [i + 1] : []));
  if (tabLines.length === 0) return raw;
  const covered = new Set(tabLines);
  const hints: Diagnostic[] = [{ severity: "error", line: tabLines[0], message: t.tabs(tabLines.length - 1) }];
  return [...hints, ...raw.filter((d) => d.line === undefined || !covered.has(d.line))];
}

function firstLine(message: string): string {
  return message.split("\n")[0] ?? message;
}
