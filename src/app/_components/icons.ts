export type SlotKind = 'reply' | 'repost' | 'like' | 'bookmark';

export type IconDef = {
  /** アイコン色 */
  color: string;
  /** UI 表示ラベル */
  label: string;
  /** 24x24 viewBox の SVG パス */
  path: string;
  /** パスの実描画範囲 (viewBox 座標系での bbox)。中央フィット描画用 */
  bbox: { x: number; y: number; w: number; h: number };
};

/** スロットの表示・配置順 (固定) */
export const SLOT_ORDER = ['reply', 'repost', 'like', 'bookmark'] as const satisfies readonly SlotKind[];

export const ICONS: Record<SlotKind, IconDef> = {
  reply: {
    color: '#1D9BF0',
    label: 'リプライ',
    path: 'M5 4 h14 c1.1 0 2 .9 2 2 v9 c0 1.1-.9 2-2 2 h-4 l-3 3 -3-3 h-4 c-1.1 0-2-.9-2-2 V6 c0-1.1 .9-2 2-2 z',
    bbox: { x: 3, y: 4, w: 18, h: 16 },
  },
  repost: {
    color: '#00BA7C',
    label: 'リポスト',
    path: 'M4.75 3.79l4.603 4.3-1.706 1.82L6 8.38v7.37c0 .97.784 1.75 1.75 1.75H13V20H7.75c-2.347 0-4.25-1.9-4.25-4.25V8.38L1.853 9.91.147 8.09l4.603-4.3zm11.5 2.71H11V4.5h5.25c2.347 0 4.25 1.9 4.25 4.25v7.37l1.647-1.53 1.706 1.82-4.603 4.3-4.603-4.3 1.706-1.82L18 15.62V8.75c0-.97-.784-1.75-1.75-1.75z',
    bbox: { x: 0.147, y: 3.79, w: 23.706, h: 16.92 },
  },
  like: {
    color: '#F91880',
    label: 'いいね',
    path: 'M12 21.638l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.82L12 21.638z',
    bbox: { x: 2.0, y: 3.0, w: 20.0, h: 18.638 },
  },
  bookmark: {
    color: '#1D9BF0',
    label: 'ブックマーク',
    path: 'M6 3 h12 v18 l-6 -4 l-6 4 z',
    bbox: { x: 6, y: 3, w: 12, h: 18 },
  },
};
