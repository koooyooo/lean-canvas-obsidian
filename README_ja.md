<img src="./logo.jpg" alt="Lean Canvas">

# Lean Canvas

[English](README.md) | 日本語

Obsidian の `lean-canvas` コードブロックに YAML を書くと、リーンキャンバスを描画するプラグインです。

## 例

言語を `lean-canvas` にしたコードブロックを書きます。

````markdown
```lean-canvas
title: Lean Canvas Obsidian Plugin
blocks:
  problem:
    items:
      - 小さなキャンバスの枠に収まるよう手でレイアウトするのが面倒
      - インタビューのメモとキャンバスが別々の場所にある。[[インタビュー]] を参照
    existing_alternatives:
      - Miro や Figma で描く
  solution:
    items:
      - Obsidian の内部リンクに対応した、決定的な YAML レンダラー
  key_metrics:
    items:
      - 週あたりのインストール数
  unique_value_proposition:
    items:
      - YAML を書けば、すぐにリーンキャンバスが描ける
    high_level_concept:
      - Obsidian の中で、テキストで書く Strategyzer
  unfair_advantage:
    items:
      - 既存の図解プラグインと Agent Skill の連携
  channels:
    items:
      - Obsidian コミュニティプラグイン
  customer_segments:
    items:
      - Obsidian で考える PM や個人開発者
    early_adopters:
      - すでに Obsidian で計画を立てている一人起業家
  cost_structure:
    items:
      - 開発時間
  revenue_streams:
    items:
      - スポンサーと寄付
```
````

各枠の項目は `items:` の下に並べます。項目は文字列で書き、`status`（`unverified` / `testing` / `validated` / `invalidated`）や `risk` を付けたいときは `text:` を使ったマップにします。

```yaml
  problem:
    items:
      - 確認に時間がかかる
      - text: 引き継ぎで情報が抜ける
        status: testing
        risk: high
```

項目ごとに `- ` から書き始めます。`text:` は 1 項目に 1 つです。項目が 2 つ以上ある枠では、頭に「・」が付きます。1 つの項目を数行で書きたいときは、`text:` の下にリストを書くか、`|` を使います。

```yaml
      - text:
          - 引き継ぎで情報が抜ける
          - （デザインから法務へ）
        status: testing
```

値を引用符で囲む必要はありません。ただし、` #` を含む値は、そこから先が YAML のコメントになるので囲んでください。

9 つのキーは名前で配置が決まり、左から右、上から下の順に並びます。

`problem`、`solution`、`key_metrics`、`unique_value_proposition`、`unfair_advantage`、`channels`、`customer_segments`、`cost_structure`、`revenue_streams`

3 つの枠にはサブ領域もあり、印刷用のワークシートと同じく、枠の下端に破線で区切って描きます。サブ領域の項目は `items:` の隣に書きます。

- `problem.existing_alternatives`: その課題が今どう解決されているか。
- `unique_value_proposition.high_level_concept`: 「Y にとっての X」というたとえ。
- `customer_segments.early_adopters`: いま最も強く課題を感じている人。

サブ領域はなくてもかまいません。項目の書き方は枠の項目と同じで、`status` と `risk` も付けられます。サブ領域に入るのは項目だけなので、名前のすぐ下にリストを書きます。`items:` を挟んで書いてもかまいません。省略形として、サブ領域のない枠は `items:` を書かずにリストだけでも書けます。

`status` と `risk` は、項目の後ろに記号で表します。本文と見分けが付くようにするためです。あわせて項目の見た目も変わります。

| 値 | 記号 | 項目の見た目 |
| --- | --- | --- |
| `status: unverified` | なし | そのまま |
| `status: testing` | ◐ | 斜体 |
| `status: validated` | ✓（アクセント色） | そのまま |
| `status: invalidated` | ✕ | 取り消し線と薄い色 |
| `risk: high` | ▲（警告色） | 警告色 |
| `risk: medium` | △（警告色） | そのまま |
| `risk: low` | ▽ | そのまま |

`risk` にそれ以外の値を書くと、その文字をそのまま表示します。記号にポインターを合わせると値を確かめられます。警告色を変えたいときは、ブロックの先頭に `risk_color:` を書きます。

```yaml
risk_color: "#d9480f"
blocks:
  ...
```

書く順番は、挿入されるテンプレートのコメントの番号がおすすめです。キーを書く順番は、枠の位置に影響しません。

## Agent Skill の YAML

`docs-lean-canvas` が出力する YAML（`canvas:` の入れ子の形式）も、同じ `lean-canvas` ブロックにそのまま貼れます。プラグインが 9 つの枠に割り当てます。`review_risks` などのレビュー用の項目は描画には使いません。

`blocks:` と `canvas:` の両方があるときは、`blocks:` を使います。

## リンク

項目のテキストに書いた `[[ノート]]` や `[[ノート|表示名]]` は Obsidian のリンクになります。クリックで開き、ホバーでページプレビューを表示します。

項目のテキストでは、簡単な書式も使えます: `**太字**`、`<u>下線</u>`、`~~取り消し線~~`。閉じていない記号はそのまま表示します。それ以外の HTML は文字として表示します。

## テンプレート

コマンドパレット（**Lean Canvas: テンプレートを挿入**）か、エディタの右クリックメニュー（**Lean Canvas テンプレートを挿入**）から挿入できます。英語表示のときは **Lean Canvas: Insert template** です。スキンは設定の既定のものになり、選べるスキンの一覧がコメントに入ります。

## 書き出し

ブロックのツールバーから、PNG / SVG をコピーまたは保存できます。書き出しは画面の表示と同じキャンバスのモデルを使います。

## 設定

- 既定のスキン: `note`、`worksheet`、`cards`。スキンを変えると、枠・見出し・塗りがまとめて変わります。`note` は Obsidian のテーマに合わせ、細い線で区切ります。`worksheet` はおなじみの印刷用の形で、各枠の番号を丸で囲み、枠の名前の下に一行の問いかけを添えます。`cards` は薄いグレーの台紙に白いカードを並べます。
- 既定の角: `auto`、`round`、`square`。`auto` はスキンごとの角を使います（3 つとも丸）。ブロックに `corner:` を書くと、そのブロックだけ変えられます。
- 既定のモード: `auto`、`light`、`dark`

## 機能

- `lean-canvas` コードブロックを 9 枠のリーンキャンバスとして描画します。既存の代替品、ハイレベルコンセプト、アーリーアダプターのサブ領域にも対応します
- ネイティブの `blocks:` 形式と、Agent Skill `docs-lean-canvas` が出力する `canvas:` 形式の両方を読めます
- 枠は文字量に合わせて大きくなります。英語は空白の位置で、日本語・中国語・韓国語は文字の間で折り返し、`、` や `。` などは行頭に来ないようにします
- 項目の中の Obsidian 内部リンクは、クリックで開き、ホバーでページプレビューを表示します
- コマンドパレットか、エディタの右クリックメニューから雛形のブロックを挿入できます
- ブロックのツールバーから、キャンバスを PNG / SVG でコピー・保存できます
- YAML が書きかけで正しくない間は、最後に描画できたキャンバスを表示したまま、エラーの行を示します
- スキン、ライト / ダーク / テーマの配色、角の形を、ブロックごと、または設定の既定値で選べます
- 設定・通知・エラー表示は英語で、Obsidian が日本語のときは日本語です

## 通信とプライバシー

このプラグインは完全にオフラインで動きます。ネットワーク通信もテレメトリの送信も行いません。

## インストール

### コミュニティプラグインから（おすすめ）

1. Obsidian で **設定 → コミュニティプラグイン** を開き、**制限モード** がオンならオフにします。
2. **閲覧** を選び、**Lean Canvas** を検索して **インストール** し、**有効化** します。

デスクトップとモバイルの両方で動きます。

### BRAT を使う（プレリリースを試す場合）

プレリリース（`x.y.z-beta.N`）を試すときは、[BRAT](https://github.com/TfTHacker/obsidian42-brat)（Beta Reviewers Auto-update Tester）で入れます。

1. Obsidian で **設定 → コミュニティプラグイン** を開き、**閲覧** から **BRAT**（作者 TfTHacker）を検索して **インストール** し、**有効化** します。
2. **設定 → BRAT** を開き、**Add Beta plugin** を選びます。
3. リポジトリに `koooyooo/lean-canvas-obsidian` を入れ、試したいプレリリースの版を選んで、**Enable after installing the plugin** をオンにします。
4. **Add Plugin** を選びます。

### GitHub Releases から

1. [最新のリリース](https://github.com/koooyooo/lean-canvas-obsidian/releases/latest) から `lean-canvas.zip` をダウンロードして展開します。中身は `main.js`、`manifest.json`、`styles.css` です。
2. この 3 つを `<Vault>/.obsidian/plugins/lean-canvas/` に置きます（フォルダがなければ作ります。`.obsidian` は隠しフォルダなので、先に隠しファイルを表示してください）。
3. Obsidian を再読み込みし、設定 → コミュニティプラグインで「Lean Canvas」を有効にします。

更新するときは、新しいリリースの 3 つのファイルで置き換えます。設定（`data.json`）はそのまま残ります。

## フィードバック

不具合の報告や機能の要望は、[GitHub Issues](https://github.com/koooyooo/lean-canvas-obsidian/issues) へお寄せください。

## 開発

```sh
npm install
npm test          # コアの単体テスト
npm run build     # main.js をビルド（公開版と同じ free エディション）
npm run dev       # 変更を監視してビルド（全スキン）
```

### Obsidian への組み込み

`VAULT` に Vault のパスを指定して実行し、Obsidian を再読み込みしてから、設定 → コミュニティプラグインで有効にします。

```sh
make install     VAULT="/path/to/vault"   # ビルドして main.js / manifest.json / styles.css をコピー
make link        VAULT="/path/to/vault"   # リポジトリをシンボリックリンク（npm run dev と組み合わせた開発用）
make uninstall   VAULT="/path/to/vault"   # 削除
```

空白を含むパス（iCloud の Vault など）も、引用符で囲めば使えます。先頭の `~` はホームディレクトリに展開されるので、`VAULT="~/Documents/MyVault"` と書けます。

## 構成

```
src/core/       UI に依存しないコア（Obsidian に依存しない）
  parse.ts      YAML → キャンバスのモデル + 診断（行番号つき）
  normalize.ts  ネイティブ形式と Agent Skill 形式 → 9 つの枠
  layout.ts     枠の大きさと文字の折り返し
  render.ts     ノート用の HTML と書き出し用の SVG
  skin.ts       スキン、配色、フォント
src/obsidian/   Obsidian 固有の部分（コードブロックの処理、リンク、書き出し、設定）
```

## ライセンス

[PolyForm Shield 1.0.0](LICENSE) — Copyright 2026 koooyooo.

このプラグインは、**仕事や企業での利用を含め、どんな目的でも**使用・改変・共有できます。禁止しているのは、このプラグイン、または作者がこのプラグインを使って提供する製品と**競合する**製品を提供することです（たとえば、コピーを販売する、有料のサービスとして提供するなど）。正確な条件は [LICENSE](LICENSE) を確認してください。
