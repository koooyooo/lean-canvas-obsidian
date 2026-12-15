<img src="./logo.jpg" alt="Lean Canvas">

# Lean Canvas

English | [日本語](README_ja.md)

Obsidian plugin that draws a Lean Canvas from YAML in a `lean-canvas` code block.

## Example

Write a fenced block whose language is `lean-canvas`:

````markdown
```lean-canvas
title: Lean Canvas Obsidian Plugin
blocks:
  problem:
    items:
      - Manual layout fitting inside small canvas boxes is tedious
      - Interview notes and the canvas live apart. See [[Interviews]]
    existing_alternatives:
      - Draw it in Miro or Figma
  solution:
    items:
      - Deterministic YAML renderer with Obsidian internal links
  key_metrics:
    items:
      - Weekly installs
  unique_value_proposition:
    items:
      - Write YAML and instantly render a Lean Canvas
    high_level_concept:
      - Text-driven Strategyzer inside Obsidian
  unfair_advantage:
    items:
      - Existing diagram plugin plus the Agent Skill ecosystem
  channels:
    items:
      - Obsidian Community Plugins
  customer_segments:
    items:
      - PMs and indie developers who think in Obsidian
    early_adopters:
      - Solo founders who already plan in Obsidian
  cost_structure:
    items:
      - Development time
  revenue_streams:
    items:
      - Sponsorships and donations
```
````

Each box lists its items under `items:`. An item is a string, or a map with `text:` when you want to add `status` (`unverified` / `testing` / `validated` / `invalidated`) and `risk`:

```yaml
  problem:
    items:
      - Slow reviews
      - text: Hand-offs get lost
        status: testing
        risk: high
```

Start each item with its own `- `; `text:` appears once per item. A box with two or more items shows them with bullets. To write one item over several lines, give `text:` a list, or use `|`:

```yaml
      - text:
          - Hand-offs get lost
          - between design and legal
        status: testing
```

Values need no quotes, unless they contain ` #`, which YAML reads as the start of a comment.

The nine keys are placed by name, left to right and top to bottom:

`problem`, `solution`, `key_metrics`, `unique_value_proposition`, `unfair_advantage`, `channels`, `customer_segments`, `cost_structure`, `revenue_streams`.

Three boxes also have a sub-area, drawn at the bottom of the box under a dashed line, as on the printed worksheet. Write the sub-area's items beside `items:`:

- `problem.existing_alternatives`: how the problem is solved today.
- `unique_value_proposition.high_level_concept`: the "X for Y" analogy.
- `customer_segments.early_adopters`: who feels the problem most today.

Sub-areas are optional. Their items follow the same rules as any other item, `status` and `risk` included. A sub-area holds nothing but items, so the list goes right under its name; writing `items:` there works too. As a shorthand, a box without a sub-area can also be written as a plain list, without `items:`.

`status` and `risk` show as symbols after the item, so they never read as part of its text, and also change how the item looks:

| Value | Symbol | Item |
| --- | --- | --- |
| `status: unverified` | (none) | as written |
| `status: testing` | ◐ | italics |
| `status: validated` | ✓ (accent color) | as written |
| `status: invalidated` | ✕ | struck out and faded |
| `risk: high` | ▲ (warning color) | warning color |
| `risk: medium` | △ (warning color) | as written |
| `risk: low` | ▽ | as written |

Any other `risk` value is shown as written. Hover over a symbol to see its value. To use your own warning color, set `risk_color:` at the top of the block:

```yaml
risk_color: "#d9480f"
blocks:
  ...
```

Recommended writing order is the comment numbers in the inserted template. Slot position does not depend on key order.

## Agent Skill YAML

YAML produced by `docs-lean-canvas` (`canvas:` nested schema) can be pasted into the same `lean-canvas` block. The plugin maps it onto the nine slots. Review fields such as `review_risks` are ignored for drawing.

If both `blocks:` and `canvas:` are present, `blocks:` is used.

## Links

`[[Note]]` and `[[Note|label]]` inside item text become Obsidian links. Click to open, hover for page preview.

Item text also supports a small inline subset: `**bold**`, `<u>underline</u>`, and `~~strikethrough~~`. Unclosed markers stay as written. Other HTML is shown as text.

## Template

Use the command palette (**Lean Canvas: Insert template**) or the editor's right-click menu (**Insert Lean Canvas template**). The template starts in your default skin and lists the others in a comment.

## Export

The block toolbar can copy or save PNG / SVG. Export uses the same canvas model as the on-screen view.

## Settings

- Default skin: `note`, `worksheet`, or `cards`. Each skin changes frames, labels, and fills together. `note` follows the Obsidian theme with hairline dividers. `worksheet` is the familiar printed form: each box carries its number in a circle and a one-line prompt under its name. `cards` lays white cards on a soft gray board.
- Default corners: `auto`, `round`, or `square`. `auto` keeps each skin's own corners (round for all three). Set `corner:` in a block to override it there.
- Default mode: `auto`, `light`, or `dark`

## Features

- Renders `lean-canvas` code blocks as the nine-box Lean Canvas, with the sub-areas Existing Alternatives, High-Level Concept, and Early Adopters
- Accepts the native `blocks:` schema and the `canvas:` schema written by the `docs-lean-canvas` Agent Skill
- Boxes grow to fit their text. English wraps at spaces; Japanese, Chinese, and Korean wrap between characters, keeping closing marks such as `、` and `。` off the start of a line
- Obsidian internal links in items, with click to open and hover for page preview
- Insert a starter block from the command palette or the editor's right-click menu
- Copy or save the canvas as PNG or SVG from the block toolbar
- While the YAML is half-written and invalid, the last canvas that rendered stays on screen, with the error line pointed out
- Skins, light / dark / theme colors, and corner shape, set per block or as defaults in settings
- The settings, notices, and error messages are in English, or in Japanese when Obsidian is set to Japanese

## Network use and privacy

The plugin works entirely offline. It makes no network requests and sends no telemetry.

## Installation

### From Community plugins (recommended)

1. In Obsidian, open **Settings → Community plugins** and turn off **Restricted mode** if it is on.
2. Select **Browse**, search for **Lean Canvas**, then **Install** and **Enable** it.

Works on desktop and mobile.

### With BRAT (for pre-releases)

To try a pre-release (`x.y.z-beta.N`), install it with [BRAT](https://github.com/TfTHacker/obsidian42-brat) (Beta Reviewers Auto-update Tester):

1. In Obsidian, open **Settings → Community plugins**, select **Browse**, search for **BRAT** (by TfTHacker), then **Install** and **Enable** it.
2. Open **Settings → BRAT** and select **Add Beta plugin**.
3. Enter the repository `koooyooo/lean-canvas-obsidian`, pick the pre-release version you want to try, and turn on **Enable after installing the plugin**.
4. Select **Add Plugin**.

### From GitHub Releases

1. Download `lean-canvas.zip` from the [latest release](https://github.com/koooyooo/lean-canvas-obsidian/releases/latest) and extract it. It contains `main.js`, `manifest.json`, and `styles.css`.
2. Put those three files in `<vault>/.obsidian/plugins/lean-canvas/` (create the folder if needed; `.obsidian` is hidden, so show hidden files first).
3. Reload Obsidian and enable "Lean Canvas" under Settings → Community plugins.

To update, replace the three files with the ones from the new release. Your settings (`data.json`) are kept.

## Feedback

Bug reports and feature requests are welcome on [GitHub Issues](https://github.com/koooyooo/lean-canvas-obsidian/issues).

## Development

```sh
npm install
npm test          # unit tests for the core
npm run build     # builds main.js (the free edition, as released)
npm run dev       # watch build (every skin)
```

### Installing into Obsidian

Run with the vault's path in `VAULT`, reload Obsidian, and enable the plugin under Settings → Community plugins.

```sh
make install     VAULT="/path/to/vault"   # build and copy main.js / manifest.json / styles.css
make link        VAULT="/path/to/vault"   # symlink the repository (for development together with npm run dev)
make uninstall   VAULT="/path/to/vault"   # remove
```

Paths containing spaces (such as iCloud vaults) work as long as they are quoted. A leading `~` is expanded to your home directory, so you can write `VAULT="~/Documents/MyVault"`.

## Structure

```
src/core/       UI-independent core (no dependency on Obsidian)
  parse.ts      YAML → canvas model + diagnostics (with line numbers)
  normalize.ts  the native and Agent Skill schemas → the nine boxes
  layout.ts     box sizes and text wrapping
  render.ts     HTML for the note and SVG for export
  skin.ts       skins, colors, and fonts
src/obsidian/   Obsidian-specific parts (code block processing, links, export, settings)
```

## License

[PolyForm Shield 1.0.0](LICENSE) — Copyright 2026 koooyooo.

You may use, change, and share this plugin for **any purpose, including at work and in companies**. What you may not do is provide a product that **competes** with this plugin, or with a product the author provides using it (for example, selling a copy of it or hosting it as a paid service). See [LICENSE](LICENSE) for the exact terms.
