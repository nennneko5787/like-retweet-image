# 設計書 — Like/Retweet 画像ジェネレーター

## 1. アーキテクチャ
- **フレームワーク**: Next.js 15 (App Router) + React 19 + TypeScript
- **パッケージマネージャ**: pnpm
- **スタイル**: CSS Modules (追加ライブラリを入れない方針)
- **描画**: HTML Canvas 2D API + Path2D (外部 SVG ライブラリ非依存)
- **形態**: 完全クライアントサイド。Canvas 処理は `'use client'` のコンポーネント内で完結し、Server Action や API Route は使わない。
- **配布**: `pnpm build && pnpm start` の Node ホスティング。または `next export` で静的化も可能な構成にする。

### 1.1 ファイル構成
```
like-retweet-image/
├── src/
│   └── app/
│       ├── layout.tsx              # メタデータ + フォント
│       ├── page.tsx                # トップページ (RSC → Client Component を呼ぶ)
│       ├── globals.css             # トークン / リセット
│       └── _components/
│           ├── LikeRetweetGenerator.tsx   # メインの Client Component
│           ├── LikeRetweetGenerator.module.css
│           ├── Dropzone.tsx               # ドロップゾーン
│           ├── Dropzone.module.css
│           └── icons.ts                   # SVG パス + bbox 定数
├── specs/
│   ├── requirements.md
│   ├── design.md
│   └── tasks.md
├── public/                       # 空 (favicon 用に空けておく)
├── next.config.mjs
├── tsconfig.json
├── package.json
└── pnpm-lock.yaml
```

## 2. UI 設計
### 2.1 画面レイアウト (デスクトップ)
```
┌──────────────────────────────────────────┐
│  Like / Retweet 画像ジェネレーター         │  ← ヘッダー
├──────────────────────────────────────────┤
│ ┌────────────┐   ┌────────────┐          │
│ │ Drop / Pick│   │ Drop / Pick│          │  ← Dropzone x 2
│ │  リポスト側 │   │  いいね側  │          │
│ └────────────┘   └────────────┘          │
│                                          │
│ [⇄ 入れ替え] [クリア] [ダウンロード]      │  ← アクションバー
├──────────────────────────────────────────┤
│      ┌── Canvas プレビュー ──┐           │
│      │  [img1]      [img2]   │           │
│      │   🔁          ❤        │           │
│      └────────────────────────┘           │
└──────────────────────────────────────────┘
```
### 2.2 モバイル
- 入力エリアを縦積み。アクションバーは横並び (`flex-wrap`)。
- Canvas プレビューは幅 100% にフィット (アスペクト比維持)。

### 2.3 デザイントークン (CSS 変数)
- 背景: `#f7f9fa` / カード: `#ffffff` / テキスト: `#0f1419` / 補助文字: `#536471`
- アクセント: `#1d9bf0` (X 青)
- Repost 緑: `#00BA7C` / Like ピンク: `#F91880`
- フォント: system-ui スタック

## 3. 合成 Canvas 仕様
### 3.1 出力サイズ
- 幅 1200 × 高さ 900 px 固定 (4:3)
- DPR は 1 で固定。PNG 出力はロスレス。

### 3.2 スロットと固定パラメータ
- スロット種別 (`SlotKind`): `reply | repost | like | bookmark`。
- 順序 (固定): `SLOT_ORDER = ['reply', 'repost', 'like', 'bookmark']`
- Canvas 上では有効スロットのみが左から順に配置される。
- 共通パラメータ:
  - `frameY = 80`, `frameH = 560` (画像枠の Y と高さ)
  - `iconY = 780` (アイコンの中心 Y)

### 3.3 有効スロット数に応じたレイアウト
| n | outerMargin | interGap | cellW | iconSize |
|---|-------------|----------|-------|----------|
| 1 |     ---     |    0     | 480   | 160      |
| 2 | 90          | 100      | 460   | 150      |
| 3 | 60          | 60       | 320   | 112      |
| 4 | 40          | 40       | 250   |  90      |

- n=1 の場合は cellW=480 の 1 枠を Canvas 中央に配置する。
- n≥2 は `cellW = (1200 - 2*outerMargin - (n-1)*interGap) / n`。
- 各セル i (0-indexed):
  - `cellX = outerMargin + i * (cellW + interGap)` (n=1 は `(1200 - cellW)/2`)
  - `frame = { x: cellX, y: frameY, w: cellW, h: frameH }`
  - `iconCenter = { cx: cellX + cellW/2, cy: iconY }`

### 3.4 色定義
- reply 青: `#1D9BF0`
- repost 緑: `#00BA7C`
- like ピンク: `#F91880`
- bookmark 青: `#1D9BF0`

### 3.5 SVG パスとバウンディングボックス
- `_components/icons.ts` に SVG パス文字列と実バウンディングボックス (`bbox: {x,y,w,h}`) を定義。
- viewBox は 24×24 統一。
- bbox は事前実測値をハードコード (要 measure):
  - reply:    `{ x: 2.0, y: 4.0, w: 20.0, h: 19.0 }`
  - repost:   `{ x: 0.147, y: 3.79, w: 23.706, h: 16.92 }`
  - like:     `{ x: 2.0, y: 3.0, w: 20.0, h: 18.638 }`
  - bookmark: `{ x: 4.0, y: 2.0, w: 16.0, h: 20.94 }`
- 描画時は bbox の長辺を `iconSize` に合わせてスケールし、中心を `(cx, cy)` に一致させる (contain フィット)。

## 4. コンポーネント設計
### 4.1 `page.tsx` (RSC)
- 静的なヘッダー・フッターを含み、`<LikeRetweetGenerator />` を呼ぶだけ。

### 4.2 `LikeRetweetGenerator.tsx` (Client Component)
- `'use client'`
- **状態**:
  ```ts
  type SlotState = { enabled: boolean; image: HTMLImageElement | null };
  const [slots, setSlots] = useState<Record<SlotKind, SlotState>>({
    reply:    { enabled: false, image: null },
    repost:   { enabled: true,  image: null },
    like:     { enabled: true,  image: null },
    bookmark: { enabled: false, image: null },
  });
  ```
- **副作用**: `useEffect` で state 変更のたび Canvas を再描画。
- **公開 API (props)**: なし。
- **子**: 各有効スロットに対して `<Dropzone kind=".." .../>`

### 4.3 `Dropzone.tsx` (Client Component)
- **Props**: `kind: SlotKind`, `label: string`, `accent: string`, `image: HTMLImageElement | null`, `onImage(file: File): void`, `onClear(): void`, `onFocusKind?(kind): void`
- **入力**: `<input type="file">`, drag&drop, サムネ + × クリア
- クリップボード貼り付けは親コンポーネントで global `paste` を購読し、直近フォーカスされたスロットへ流す。

### 4.4 `SlotToggleBar` (Generator 内 or 別ファイル)
- 4 種すべてのスロットの ON/OFF を切り替えるチップ列。
- 有効時は背景がアイコン色、無効時は枠線のみ。
- ラベル: リプライ / リポスト / いいね / ブックマーク

### 4.5 `icons.ts`
```ts
export type SlotKind = 'reply' | 'repost' | 'like' | 'bookmark';
export type IconDef = {
  color: string;
  label: string;   // UI 表示用
  path: string;    // 24x24 viewBox
  bbox: { x: number; y: number; w: number; h: number };
};
export const SLOT_ORDER: readonly SlotKind[];
export const ICONS: Record<SlotKind, IconDef>;
```

## 5. データフロー
```
[File Input / Drop / Paste]
      ↓ (File)
[FileReader.readAsDataURL]
      ↓ (dataURL)
[new Image(); img.src = dataURL]
      ↓ (onload)
[useState → setLeft/setRight]
      ↓
[useEffect → render() → Canvas に再描画]
      ↓ (ダウンロード時)
[canvas.toBlob('image/png') → <a download>]
```

## 6. 例外処理 / エッジケース
- 非画像ファイル: `file.type.startsWith('image/')` で弾き、エラートーストを表示。
- GIF: 1 フレーム目の静止画として扱う (Canvas 標準挙動)。
- 片方のみ選択: 未選択側は破線枠 + 「〜を選んでください」プレースホルダー。
- SSR: Canvas / Image / FileReader は SSR で使えないため、生成器は Client Component に閉じ込める。

## 7. アクセシビリティ
- 各 Dropzone を `<label>` でラップし、`<input type="file">` に紐付ける。
- ボタンは全て `<button type="button">`。
- Canvas に `role="img"` と `aria-label="合成プレビュー"` を付与。
- ドロップゾーンには視覚的なフォーカスリング (`:focus-within`)。

## 8. 開発 / 実行コマンド
- `pnpm install`
- `pnpm dev` — 開発サーバー (port 5173)
- `pnpm build` — 本番ビルド (静的エクスポート `out/` を生成)
- `pnpm start` — 本番サーバー (静的エクスポートを使う場合は不要)

## 9. デプロイ (Cloudflare Pages)
### 9.1 静的エクスポート方針
- 本アプリはサーバー処理を一切持たない Client Component 主体の構成。
- そのため `next.config.mjs` に以下を設定して静的エクスポート化する:
  ```js
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
  ```
- `pnpm build` すると `out/` に完全静的な HTML/JS/CSS が生成される。

### 9.2 Cloudflare Pages 設定
- ダッシュボードで GitHub リポジトリを接続
- Framework preset: **Next.js (Static HTML Export)**
- Build command: `pnpm build`
- Build output directory: `out`
- Node バージョン: 22 以上 (プロジェクト要件)

### 9.3 なぜ Cloudflare Pages か
- 無料プランで帯域・リクエスト数が **無制限** (他社は月 100GB 制限)
- 制限はビルド回数 500/月のみで、ランタイム側はスケール自由
- 静的エクスポートなのでエッジキャッシュとの相性が良い

## 10. テスト観点
- 2 枚選択 → プレビュー表示 → ダウンロード
- 片方だけ選択したときのプレースホルダー
- 入れ替え / クリアの挙動
- 非画像ファイルを弾く
- モバイル幅 (375px) でも UI が破綻しない
- SSR エラーが出ない (`useEffect` 内でのみ Canvas API を触る)
- `pnpm build && node .claude/serve-out.js` で `out/` を配信して同等に動作する
