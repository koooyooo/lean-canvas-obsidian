import {
  getLinkpath,
  Keymap,
  MarkdownRenderChild,
  MarkdownView,
  Notice,
  Plugin,
  sanitizeHTMLToDom,
  setIcon,
  type Editor,
  type HoverParent,
  type HoverPopover,
  type MarkdownPostProcessorContext,
  type PaneType,
} from "obsidian";
import { leanCanvasTemplate, renderLeanCanvas, type Diagnostic, type SkinName } from "../core";
import { currentLang, uiText } from "./i18n";
import { canvasMeasure, copySvgAsPng, copyText, downloadBlob, rasterize, readTheme } from "./env";
import { LeanCanvasSettingTab, sanitizeSettings, type LeanCanvasSettings } from "./settings";

const HOVER_SOURCE = "lean-canvas";

export default class LeanCanvasPlugin extends Plugin {
  settings: LeanCanvasSettings = sanitizeSettings(null);
  readonly lastGoodSource = new Map<string, string>();
  readonly blocks = new Set<LeanCanvasBlock>();

  async onload(): Promise<void> {
    this.settings = sanitizeSettings(await this.loadData());
    this.addSettingTab(new LeanCanvasSettingTab(this.app, this));
    this.registerHoverLinkSource(HOVER_SOURCE, { display: "Lean Canvas", defaultMod: true });
    this.addCommand({
      id: "insert-template",
      name: uiText().insertTemplate,
      editorCallback: (editor) => insertTemplate(editor, this.settings.defaultSkin),
    });
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor) => {
        menu.addItem((item) =>
          item
            .setTitle(uiText().insertTemplateMenu)
            .setIcon("layout-grid")
            .onClick(() => insertTemplate(editor, this.settings.defaultSkin)),
        );
      }),
    );
    this.registerMarkdownCodeBlockProcessor("lean-canvas", (source, el, ctx) => {
      ctx.addChild(new LeanCanvasBlock(el, source, this, blockKey(el, ctx), ctx));
    });
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    for (const block of this.blocks) block.render();
  }
}

function blockKey(el: HTMLElement, ctx: MarkdownPostProcessorContext): string | undefined {
  const info = ctx.getSectionInfo(el);
  return info ? `${ctx.sourcePath}#${info.lineStart}` : undefined;
}

function insertTemplate(editor: Editor, skin: SkinName): void {
  const from = editor.getCursor("from");
  const to = editor.getCursor("to");
  const before = editor.getLine(from.line).slice(0, from.ch);
  const after = editor.getLine(to.line).slice(to.ch);
  const prefix = before.length > 0 ? "\n" : "";
  const suffix = after.length > 0 ? "\n" : "";
  const body = leanCanvasTemplate(skin);
  const block = `${prefix}\`\`\`lean-canvas\n${body}\n\`\`\`${suffix}`;
  editor.replaceRange(block, from, to);
}

class LeanCanvasBlock extends MarkdownRenderChild implements HoverParent {
  hoverPopover: HoverPopover | null = null;

  constructor(
    containerEl: HTMLElement,
    private readonly source: string,
    private readonly plugin: LeanCanvasPlugin,
    private readonly key: string | undefined,
    private readonly ctx: MarkdownPostProcessorContext,
  ) {
    super(containerEl);
  }

  private get sourcePath(): string {
    return this.ctx.sourcePath;
  }

  onload(): void {
    this.plugin.blocks.add(this);
    this.render();
    this.registerEvent(this.plugin.app.workspace.on("css-change", () => this.render()));
    this.registerEvent(this.plugin.app.metadataCache.on("resolved", () => this.markUnresolved()));
  }

  onunload(): void {
    this.plugin.blocks.delete(this);
  }

  render(): void {
    const el = this.containerEl;
    el.empty();
    const root = el.createDiv({ cls: "lc-block" });
    const opts = {
      theme: readTheme(root),
      measure: canvasMeasure,
      lang: currentLang(),
      defaultSkin: this.plugin.settings.defaultSkin,
      defaultMode: this.plugin.settings.defaultMode,
      defaultCorner: this.plugin.settings.defaultCorner,
      width: Math.max(640, Math.floor(root.clientWidth || 960)),
    };

    let source = this.source;
    let result = renderLeanCanvas(source, opts);
    let stale = false;

    if (result.html) {
      if (this.key) this.plugin.lastGoodSource.set(this.key, source);
    } else {
      const previous = this.key ? this.plugin.lastGoodSource.get(this.key) : undefined;
      if (previous !== undefined) {
        const fallback = renderLeanCanvas(previous, opts);
        if (fallback.html) {
          result = { ...fallback, diagnostics: result.diagnostics };
          source = previous;
          stale = true;
        }
      }
    }

    if (result.html) {
      const toolbar = root.createDiv({ cls: "lc-toolbar" });
      toolbar.addEventListener("mousedown", (evt) => evt.stopPropagation());
      this.iconButton(toolbar, "code", uiText().editSource, "lc-edit", () => this.editSource());
      this.iconButton(toolbar, "image", uiText().copyAsPng, "", () => void this.copyPng(source));
      this.iconButton(toolbar, "file-code", uiText().copyAsSvg, "", () => void this.copySvg(source));
      this.iconButton(toolbar, "download", uiText().savePng, "", () => void this.savePng(source));
      this.iconButton(toolbar, "file-down", uiText().saveSvg, "", () => void this.saveSvg(source));

      const host = root.createDiv({
        cls: `lc-host is-skin-${result.skin} is-mode-${result.mode}${stale ? " is-stale" : ""}`,
      });
      host.appendChild(sanitizeHTMLToDom(result.html));
      this.setupLinks(host);
    }

    renderDiagnostics(root, result.diagnostics, stale);
  }

  private iconButton(toolbar: HTMLElement, icon: string, label: string, extra: string, onClick: () => void): void {
    const btn = toolbar.createEl("button", { cls: `clickable-icon ${extra}`.trim(), attr: { "aria-label": label } });
    setIcon(btn, icon);
    btn.addEventListener("click", (evt) => {
      evt.preventDefault();
      evt.stopPropagation();
      onClick();
    });
  }

  private setupLinks(host: HTMLElement): void {
    const { workspace } = this.plugin.app;
    const linkAt = (target: EventTarget | null): Element | null =>
      target instanceof Element ? target.closest(".lc-link[data-href]") : null;
    const open = (evt: MouseEvent, newLeaf: PaneType | boolean) => {
      const link = linkAt(evt.target);
      if (!link) return;
      evt.preventDefault();
      evt.stopPropagation();
      void workspace.openLinkText(link.getAttribute("data-href") ?? "", this.sourcePath, newLeaf);
    };
    host.addEventListener("mousedown", (evt) => {
      if (linkAt(evt.target)) evt.stopPropagation();
    });
    host.addEventListener("click", (evt) => {
      if (linkAt(evt.target)) return open(evt, Keymap.isModEvent(evt));
      if (!(window.getSelection()?.isCollapsed ?? true)) return;
      evt.preventDefault();
      this.editSource();
    });
    host.addEventListener("auxclick", (evt) => {
      if (evt.button === 1) open(evt, true);
    });
    host.addEventListener("mouseover", (evt) => {
      const link = linkAt(evt.target);
      if (!link) return;
      workspace.trigger("hover-link", {
        event: evt,
        source: HOVER_SOURCE,
        hoverParent: this,
        targetEl: link,
        linktext: link.getAttribute("data-href") ?? "",
        sourcePath: this.sourcePath,
      });
    });
    this.markUnresolved();
  }

  private markUnresolved(): void {
    const { metadataCache } = this.plugin.app;
    this.containerEl.querySelectorAll(".lc-link[data-href]").forEach((link) => {
      const path = getLinkpath(link.getAttribute("data-href") ?? "");
      const resolved = path === "" || metadataCache.getFirstLinkpathDest(path, this.sourcePath) !== null;
      link.classList.toggle("is-unresolved", !resolved);
    });
  }

  private editSource(): void {
    const info = this.ctx.getSectionInfo(this.containerEl);
    if (!info) return;
    let view: MarkdownView | undefined;
    this.plugin.app.workspace.iterateAllLeaves((leaf) => {
      if (!view && leaf.view instanceof MarkdownView && leaf.view.containerEl.contains(this.containerEl)) view = leaf.view;
    });
    if (!view || view.getMode() !== "source") return;
    const line = Math.min(info.lineStart + 1, info.lineEnd);
    view.editor.setCursor({ line, ch: 0 });
    view.editor.focus();
  }

  private renderExport(source: string) {
    return renderLeanCanvas(source, {
      theme: readTheme(this.containerEl),
      measure: canvasMeasure,
      defaultSkin: this.plugin.settings.defaultSkin,
      defaultMode: this.plugin.settings.defaultMode,
      defaultCorner: this.plugin.settings.defaultCorner,
    });
  }

  private async copyPng(source: string): Promise<void> {
    try {
      const { svg, width, height } = this.renderExport(source);
      if (!svg) throw new Error("nothing to export");
      await copySvgAsPng(svg, width, height);
      new Notice(uiText().copied);
    } catch (e) {
      console.error(e);
      new Notice(uiText().copyFailed(e instanceof Error ? e.message : String(e)));
    }
  }

  private async copySvg(source: string): Promise<void> {
    try {
      const { svg } = this.renderExport(source);
      if (!svg) throw new Error("nothing to export");
      await copyText(svg);
      new Notice(uiText().copied);
    } catch (e) {
      console.error(e);
      new Notice(uiText().copyFailed(e instanceof Error ? e.message : String(e)));
    }
  }

  private async savePng(source: string): Promise<void> {
    try {
      const { svg, width, height } = this.renderExport(source);
      if (!svg) throw new Error("nothing to export");
      downloadBlob("lean-canvas.png", await rasterize(svg, width, height, 2));
      new Notice(uiText().saved);
    } catch (e) {
      console.error(e);
      new Notice(uiText().copyFailed(e instanceof Error ? e.message : String(e)));
    }
  }

  private async saveSvg(source: string): Promise<void> {
    try {
      const { svg } = this.renderExport(source);
      if (!svg) throw new Error("nothing to export");
      downloadBlob("lean-canvas.svg", new Blob([svg], { type: "image/svg+xml" }));
      new Notice(uiText().saved);
    } catch (e) {
      console.error(e);
      new Notice(uiText().copyFailed(e instanceof Error ? e.message : String(e)));
    }
  }
}

function renderDiagnostics(root: HTMLElement, diagnostics: Diagnostic[], stale: boolean): void {
  if (diagnostics.length === 0 && !stale) return;
  const t = uiText();
  const box = root.createDiv({ cls: "lc-diagnostics" });
  if (stale) box.createDiv({ cls: "lc-diag is-error", text: t.staleNotice });
  else if (diagnostics.some((d) => d.severity === "error") && !root.querySelector(".lc-host")) {
    box.createDiv({ cls: "lc-diag is-error", text: t.renderFailed });
  }
  for (const d of diagnostics) {
    box.createDiv({
      cls: `lc-diag is-${d.severity}`,
      text: `${d.line ? t.line(d.line) : ""}${d.message}`,
    });
  }
}
