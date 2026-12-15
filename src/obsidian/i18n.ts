import { moment } from "obsidian";
import { toLang, type CornerName, type Lang, type ModeName, type SkinName } from "../core";

export function currentLang(): Lang {
  return toLang(moment.locale());
}

export interface UiText {
  skins: Record<SkinName, string>;
  modes: Record<ModeName, string>;
  corners: Record<CornerName, string>;
  defaultSkin: [string, string];
  defaultMode: [string, string];
  defaultCorner: [string, string];
  copyAsPng: string;
  copyAsSvg: string;
  savePng: string;
  saveSvg: string;
  editSource: string;
  insertTemplate: string;
  insertTemplateMenu: string;
  copied: string;
  saved: string;
  copyFailed(reason: string): string;
  staleNotice: string;
  renderFailed: string;
  line(n: number): string;
}

const EN: UiText = {
  skins: {
    note: "Note (Obsidian hairline canvas)",
    worksheet: "Worksheet (numbered boxes with prompts)",
    cards: "Cards (white cards on a soft gray board)",
    mint: "Mint (cards tinted mint green)",
    editorial: "Editorial (magazine columns under bold rules)",
    pastel: "Pastel (soft-colored cards on a warm board)",
    comic: "Comic (manga panels with bold ink frames)",
    sketch: "Sketch (hand-drawn whiteboard with tape labels)",
    form: "Form (printed form filled in by pen)",
    doodle: "Doodle (plain grid with a hand-drawn doodle in each box)",
  },
  modes: {
    auto: "Auto (follow the Obsidian theme)",
    light: "Light",
    dark: "Dark",
  },
  defaultSkin: ["Default skin", "Used when the block does not set `skin:`."],
  corners: {
    auto: "Auto (the skin's own corners)",
    round: "Round",
    square: "Square",
  },
  defaultMode: ["Default mode", "Used when the block does not set `mode:`."],
  defaultCorner: [
    "Default corners",
    "Corners of blocks without `corner:`. Auto keeps the skin's own corners (round for Note / Worksheet / Cards / Mint / Pastel, square for Comic / Form). " +
      "Has no effect on Editorial and Sketch. Override per block with `corner: auto | round | square`.",
  ],
  copyAsPng: "Copy as PNG",
  copyAsSvg: "Copy as SVG",
  savePng: "Save PNG",
  saveSvg: "Save SVG",
  editSource: "Edit YAML",
  insertTemplate: "Insert template",
  insertTemplateMenu: "Insert Lean Canvas template",
  copied: "Copied to clipboard",
  saved: "Saved",
  copyFailed: (reason) => `Export failed: ${reason}`,
  staleNotice: "Showing the last canvas that rendered. Fix the YAML to update it.",
  renderFailed: "Could not render this Lean Canvas.",
  line: (n) => `Line ${n}: `,
};

const JA: UiText = {
  ...EN,
  skins: {
    note: "Note（ノートに溶ける細線のキャンバス）",
    worksheet: "Worksheet（番号とヒントを添えた定番の記入シート）",
    cards: "Cards（淡いグレーの台に白いカード）",
    mint: "Mint（ミント色のカード）",
    editorial: "Editorial（太い罫線で区切る雑誌風の段組み）",
    pastel: "Pastel（温かみのある台にパステルカラーのカード）",
    comic: "Comic（太い枠線で区切った漫画のコマ割り）",
    sketch: "Sketch（手描きのホワイトボードにテープのラベル）",
    form: "Form（ペンで書き込んだ印刷の記入用紙）",
    doodle: "Doodle（シンプルな罫線に、枠ごとの手描きのイラスト）",
  },
  modes: {
    auto: "自動（Obsidian のテーマに合わせる）",
    light: "ライト",
    dark: "ダーク",
  },
  defaultSkin: ["既定のスキン", "ブロックに `skin:` が無いときに使います。"],
  corners: {
    auto: "自動（スキン本来の角）",
    round: "丸",
    square: "角",
  },
  defaultMode: ["既定のモード", "ブロックに `mode:` が無いときに使います。"],
  defaultCorner: [
    "既定の角の形",
    "`corner:` を書いていないブロックの角です。自動はスキン本来の角（Note / Worksheet / Cards / Mint / Pastel は丸、Comic / Form は角）です。" +
      "Editorial・Sketch には効きません。ブロックごとに `corner: auto | round | square` で上書きできます。",
  ],
  copyAsPng: "PNG としてコピー",
  copyAsSvg: "SVG としてコピー",
  savePng: "PNG を保存",
  saveSvg: "SVG を保存",
  editSource: "YAML を編集",
  insertTemplate: "テンプレートを挿入",
  insertTemplateMenu: "Lean Canvas テンプレートを挿入",
  copied: "クリップボードにコピーしました",
  saved: "保存しました",
  copyFailed: (reason) => `書き出しに失敗しました: ${reason}`,
  staleNotice: "最後に描けたキャンバスを表示しています。YAML を直すと更新されます。",
  renderFailed: "この Lean Canvas を描画できませんでした。",
  line: (n) => `${n} 行目: `,
};

export function uiText(): UiText {
  return currentLang() === "ja" ? JA : EN;
}
