import { App, PluginSettingTab, Setting } from "obsidian";
import { CORNER_NAMES, EDITION, MODE_NAMES, skinsFor, type CornerName, type ModeName, type SkinName } from "../core";
import { uiText } from "./i18n";
import type LeanCanvasPlugin from "./main";

export interface LeanCanvasSettings {
  defaultSkin: SkinName;
  defaultMode: ModeName;
  /** Corner shape for blocks that do not set `corner:`. */
  defaultCorner: CornerName;
}

export const DEFAULT_SETTINGS: LeanCanvasSettings = {
  defaultSkin: "note",
  defaultMode: "auto",
  defaultCorner: "auto",
};

/** The skins this build offers; a saved default outside them falls back to note. */
const SKINS = skinsFor(EDITION);

export function sanitizeSettings(data: unknown): LeanCanvasSettings {
  const d = (data ?? {}) as Partial<Record<keyof LeanCanvasSettings, unknown>>;
  const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
    (allowed as readonly unknown[]).includes(v) ? (v as T) : fallback;
  return {
    defaultSkin: pick(d.defaultSkin, SKINS, DEFAULT_SETTINGS.defaultSkin),
    defaultMode: pick(d.defaultMode, MODE_NAMES, DEFAULT_SETTINGS.defaultMode),
    defaultCorner: pick(d.defaultCorner, CORNER_NAMES, DEFAULT_SETTINGS.defaultCorner),
  };
}

export class LeanCanvasSettingTab extends PluginSettingTab {
  constructor(
    app: App,
    private readonly plugin: LeanCanvasPlugin,
  ) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    const s = this.plugin.settings;
    const t = uiText();
    const skinLabels = Object.fromEntries(SKINS.map((k) => [k, t.skins[k]])) as Record<SkinName, string>;
    this.dropdown(t.defaultSkin, skinLabels, s.defaultSkin, (v) => (s.defaultSkin = v));
    this.dropdown(t.defaultMode, t.modes, s.defaultMode, (v) => (s.defaultMode = v));
    this.dropdown(t.defaultCorner, t.corners, s.defaultCorner, (v) => (s.defaultCorner = v));
  }

  private dropdown<T extends string>(
    [name, desc]: [string, string],
    labels: Record<T, string>,
    value: T,
    set: (v: T) => void,
  ): void {
    new Setting(this.containerEl)
      .setName(name)
      .setDesc(desc)
      .addDropdown((d) => {
        for (const [k, label] of Object.entries(labels) as [T, string][]) d.addOption(k, label);
        d.setValue(value).onChange(async (v) => {
          set(v as T);
          await this.plugin.saveSettings();
        });
      });
  }
}
