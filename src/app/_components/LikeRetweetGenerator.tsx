'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Dropzone from './Dropzone';
import styles from './LikeRetweetGenerator.module.css';
import { ICONS, SLOT_ORDER, type SlotKind } from './icons';

const CANVAS_W = 1200;
const CANVAS_H = 900;
const FRAME_Y = 80;
const FRAME_H = 560;
const ICON_Y = 780;

type SlotState = { enabled: boolean; image: HTMLImageElement | null };
type SlotMap = Record<SlotKind, SlotState>;

const INITIAL_SLOTS: SlotMap = {
  reply: { enabled: false, image: null },
  repost: { enabled: true, image: null },
  like: { enabled: true, image: null },
  bookmark: { enabled: false, image: null },
};

const LAYOUT_PLACEHOLDER = {
  border: '#cfd9de',
  bg: '#f7f9fa',
  text: '#8b98a5',
};

function computeLayout(n: number) {
  // n=1 は中央 480px 枠 / n>=2 は等間隔
  if (n <= 1) {
    return { outerMargin: (CANVAS_W - 480) / 2, interGap: 0, cellW: 480, iconSize: 160 };
  }
  const params =
    n === 2
      ? { outerMargin: 90, interGap: 100, iconSize: 150 }
      : n === 3
        ? { outerMargin: 60, interGap: 60, iconSize: 112 }
        : { outerMargin: 40, interGap: 40, iconSize: 90 };
  const available = CANVAS_W - 2 * params.outerMargin - (n - 1) * params.interGap;
  const cellW = available / n;
  return { ...params, cellW };
}

function loadFileAsImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('画像ファイルを選んでください'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ファイルの読み込みに失敗しました'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('画像として読み込めませんでした'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function timestamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return (
    d.getFullYear().toString() +
    p(d.getMonth() + 1) +
    p(d.getDate()) +
    p(d.getHours()) +
    p(d.getMinutes()) +
    p(d.getSeconds())
  );
}

export default function LikeRetweetGenerator() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [slots, setSlots] = useState<SlotMap>(INITIAL_SLOTS);
  const [toast, setToast] = useState<string | null>(null);
  const lastFocusedKind = useRef<SlotKind>('repost');

  const activeKinds = useMemo(
    () => SLOT_ORDER.filter((k) => slots[k].enabled),
    [slots],
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  const setImage = useCallback((kind: SlotKind, img: HTMLImageElement | null) => {
    setSlots((prev) => ({ ...prev, [kind]: { ...prev[kind], image: img } }));
  }, []);

  const handleImage = useCallback(
    async (kind: SlotKind, file: File) => {
      try {
        const img = await loadFileAsImage(file);
        setImage(kind, img);
      } catch (e) {
        showToast(e instanceof Error ? e.message : '読み込みに失敗しました');
      }
    },
    [setImage, showToast],
  );

  const toggleEnabled = useCallback((kind: SlotKind) => {
    setSlots((prev) => ({
      ...prev,
      [kind]: { ...prev[kind], enabled: !prev[kind].enabled },
    }));
    if (lastFocusedKind.current === kind) {
      // 直近フォーカスが無効化された場合、次に有効なスロットへフォールバック
      const remaining = SLOT_ORDER.find((k) => k !== kind && slots[k].enabled);
      if (remaining) lastFocusedKind.current = remaining;
    }
  }, [slots]);

  const reverseImages = useCallback(() => {
    setSlots((prev) => {
      const active = SLOT_ORDER.filter((k) => prev[k].enabled);
      const images = active.map((k) => prev[k].image);
      images.reverse();
      const next: SlotMap = { ...prev };
      active.forEach((k, i) => {
        next[k] = { ...prev[k], image: images[i] };
      });
      return next;
    });
  }, []);

  const clearImages = useCallback(() => {
    setSlots((prev) => {
      const next: SlotMap = { ...prev };
      for (const k of SLOT_ORDER) next[k] = { ...prev[k], image: null };
      return next;
    });
  }, []);

  const download = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) {
        showToast('画像の生成に失敗しました');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `like-retweet-${timestamp()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  }, [showToast]);

  // --- 描画 ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    if (activeKinds.length === 0) {
      ctx.fillStyle = LAYOUT_PLACEHOLDER.text;
      ctx.font = '600 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('スロットを 1 つ以上有効化してください', CANVAS_W / 2, CANVAS_H / 2);
      return;
    }

    const layout = computeLayout(activeKinds.length);
    activeKinds.forEach((kind, i) => {
      const cellX = layout.outerMargin + i * (layout.cellW + layout.interGap);
      const frame = { x: cellX, y: FRAME_Y, w: layout.cellW, h: FRAME_H };
      const img = slots[kind].image;
      if (img) {
        drawImageContain(ctx, img, frame.x, frame.y, frame.w, frame.h);
      } else {
        drawPlaceholder(ctx, frame, ICONS[kind].label);
      }
      const cx = cellX + layout.cellW / 2;
      drawIcon(ctx, kind, cx, ICON_Y, layout.iconSize);
    });
  }, [activeKinds, slots]);

  // --- クリップボード貼り付け ---
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            let target = lastFocusedKind.current;
            if (!slots[target].enabled) {
              const fallback = SLOT_ORDER.find((k) => slots[k].enabled);
              if (!fallback) return;
              target = fallback;
            }
            void handleImage(target, file);
            return;
          }
        }
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [handleImage, slots]);

  const hasAny = activeKinds.some((k) => slots[k].image !== null);
  const canReverse = activeKinds.length >= 2;

  return (
    <>
      <section className={styles.chipRow} aria-label="アイコン選択">
        {SLOT_ORDER.map((kind) => {
          const icon = ICONS[kind];
          const enabled = slots[kind].enabled;
          return (
            <button
              key={kind}
              type="button"
              className={`${styles.chip} ${enabled ? styles.chipActive : ''}`}
              onClick={() => toggleEnabled(kind)}
              style={
                enabled
                  ? { background: icon.color, borderColor: icon.color, color: '#fff' }
                  : { color: icon.color, borderColor: icon.color }
              }
              aria-pressed={enabled}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
                <path d={icon.path} />
              </svg>
              {icon.label}
            </button>
          );
        })}
      </section>

      <section className={styles.dropRow} aria-label="画像入力" data-count={activeKinds.length}>
        {activeKinds.map((kind) => (
          <Dropzone
            key={kind}
            kind={kind}
            icon={ICONS[kind]}
            image={slots[kind].image}
            onImage={(f) => handleImage(kind, f)}
            onClear={() => setImage(kind, null)}
            onFocusKind={(k) => (lastFocusedKind.current = k)}
          />
        ))}
      </section>

      <section className={styles.actions} aria-label="操作">
        <button
          type="button"
          className={`${styles.btn} ${styles.btnOutline}`}
          onClick={reverseImages}
          disabled={!canReverse}
        >
          ⇄ 入れ替え
        </button>
        <button type="button" className={`${styles.btn} ${styles.btnOutline}`} onClick={clearImages}>
          クリア
        </button>
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary}`}
          onClick={download}
          disabled={!hasAny}
        >
          画像をダウンロード
        </button>
      </section>

      <section className={styles.preview} aria-label="プレビュー">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          role="img"
          aria-label="合成プレビュー"
          className={styles.canvas}
        />
      </section>

      {toast ? (
        <div className={styles.toast} role="status" aria-live="polite">
          {toast}
        </div>
      ) : null}
    </>
  );
}

function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawPlaceholder(
  ctx: CanvasRenderingContext2D,
  frame: { x: number; y: number; w: number; h: number },
  label: string,
) {
  ctx.save();
  ctx.fillStyle = LAYOUT_PLACEHOLDER.bg;
  ctx.fillRect(frame.x, frame.y, frame.w, frame.h);
  ctx.strokeStyle = LAYOUT_PLACEHOLDER.border;
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(frame.x + 1.5, frame.y + 1.5, frame.w - 3, frame.h - 3);
  ctx.setLineDash([]);
  ctx.fillStyle = LAYOUT_PLACEHOLDER.text;
  ctx.font = '600 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${label}の画像`, frame.x + frame.w / 2, frame.y + frame.h / 2 - 12);
  ctx.font = '400 20px system-ui, sans-serif';
  ctx.fillText('を選んでください', frame.x + frame.w / 2, frame.y + frame.h / 2 + 24);
  ctx.restore();
}

function drawIcon(
  ctx: CanvasRenderingContext2D,
  kind: SlotKind,
  cx: number,
  cy: number,
  size: number,
) {
  const def = ICONS[kind];
  const bb = def.bbox;
  const scale = size / Math.max(bb.w, bb.h);
  const drawnW = bb.w * scale;
  const drawnH = bb.h * scale;
  const originX = cx - drawnW / 2 - bb.x * scale;
  const originY = cy - drawnH / 2 - bb.y * scale;
  ctx.save();
  ctx.translate(originX, originY);
  ctx.scale(scale, scale);
  ctx.fillStyle = def.color;
  ctx.fill(new Path2D(def.path));
  ctx.restore();
}
