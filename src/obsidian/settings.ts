import { App, PluginSettingTab, Setting, type SettingDefinitionItem } from "obsidian";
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

  /** Obsidian 1.13.0 and later draws the tab from this, and finds the settings in its search. */
  getSettingDefinitions(): SettingDefinitionItem[] {
    return this.dropdowns().map(({ key, name, desc, options }) => ({
      name,
      desc,
      control: { type: "dropdown", key, options },
    }));
  }

  /** Saves through the plugin, so the canvases on screen are drawn again. */
  async setControlValue(key: string, value: unknown): Promise<void> {
    this.plugin.settings = sanitizeSettings({ ...this.plugin.settings, [key]: value });
    await this.plugin.saveSettings();
  }

  /** The same settings for Obsidian before 1.13.0, which does not call getSettingDefinitions(). */
  display(): void {
    this.containerEl.empty();
    for (const { key, name, desc, options } of this.dropdowns()) {
      new Setting(this.containerEl)
        .setName(name)
        .setDesc(desc)
        .addDropdown((d) =>
          d
            .addOptions(options)
            .setValue(this.plugin.settings[key])
            .onChange((v) => this.setControlValue(key, v)),
        );
    }
  }

  private dropdowns(): { key: keyof LeanCanvasSettings; name: string; desc: string; options: Record<string, string> }[] {
    const t = uiText();
    const skins = Object.fromEntries(SKINS.map((k) => [k, t.skins[k]]));
    return [
      { key: "defaultSkin", name: t.defaultSkin[0], desc: t.defaultSkin[1], options: skins },
      { key: "defaultMode", name: t.defaultMode[0], desc: t.defaultMode[1], options: t.modes },
      { key: "defaultCorner", name: t.defaultCorner[0], desc: t.defaultCorner[1], options: t.corners },
    ];
  }
}
