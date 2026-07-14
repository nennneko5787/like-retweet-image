# タスク分解書 — Like/Retweet 画像ジェネレーター (Next.js 版)

要件・設計を実装単位に落とし込んだリスト。上から順に進める。

## Phase 0: プロジェクト scaffold
- [ ] **T-1** `package.json` を作成 (next 15 / react 19 / typescript / @types/*)。
- [ ] **T-2** `tsconfig.json` を作成 (Next.js 標準)。
- [ ] **T-3** `next.config.mjs` を作成 (最小)。
- [ ] **T-4** `pnpm install` を実行。
- [ ] **T-5** `.gitignore` を追加 (node_modules / .next 等)。

## Phase 1: 骨組み
- [ ] **T-6** `src/app/layout.tsx` にメタデータ設定。
- [ ] **T-7** `src/app/globals.css` にトークンとリセットを記述。
- [ ] **T-8** `src/app/page.tsx` にヘッダー・フッターと Generator の呼び出しを実装。

## Phase 2: アイコン定数
- [ ] **T-9** `src/app/_components/icons.ts` に repost / heart の SVG パス + bbox を定義。

## Phase 3: Dropzone
- [ ] **T-10** `Dropzone.tsx` — file input / drag&drop / サムネ / × クリアを実装。
- [ ] **T-11** `Dropzone.module.css` — ドロップゾーンのスタイル。

## Phase 4: LikeRetweetGenerator
- [ ] **T-12** `LikeRetweetGenerator.tsx` — 状態管理と `useEffect` による再描画。
- [ ] **T-13** クリップボード貼り付け (global paste) を実装。
- [ ] **T-14** 入れ替え / クリア / ダウンロードのハンドラを実装。
- [ ] **T-15** `LikeRetweetGenerator.module.css` — 全体レイアウトとアクションバー。

## Phase 5: 旧ファイル整理
- [ ] **T-16** `index.html` / `style.css` / `script.js` / `.claude/server.js` を削除。
- [ ] **T-17** `.claude/launch.json` を `pnpm dev` 用に更新 (port 5173)。

## Phase 6: 動作確認
- [ ] **T-18** `pnpm dev` を起動しブラウザで動作確認。
  - 2 枚選択 → プレビュー表示 → PNG ダウンロード
  - 片方だけ選択したときのプレースホルダー
  - 入れ替え / クリア / ペースト
  - SSR エラーやコンソール警告が出ないこと
