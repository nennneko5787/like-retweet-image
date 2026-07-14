'use client';

import {
  DragEvent,
  FocusEvent,
  MouseEvent as ReactMouseEvent,
  useCallback,
  useId,
  useState,
} from 'react';
import styles from './Dropzone.module.css';
import type { IconDef, SlotKind } from './icons';

type Props = {
  kind: SlotKind;
  icon: IconDef;
  image: HTMLImageElement | null;
  onImage: (file: File) => void;
  onClear: () => void;
  onFocusKind?: (kind: SlotKind) => void;
};

export default function Dropzone({
  kind,
  icon,
  image,
  onImage,
  onClear,
  onFocusKind,
}: Props) {
  const [isDragOver, setDragOver] = useState(false);
  const inputId = useId();

  const stopAndPreventDefault = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragEnter = useCallback((e: DragEvent<HTMLLabelElement>) => {
    stopAndPreventDefault(e);
    setDragOver(true);
  }, []);
  const handleDragOver = useCallback((e: DragEvent<HTMLLabelElement>) => {
    stopAndPreventDefault(e);
    setDragOver(true);
  }, []);
  const handleDragLeave = useCallback((e: DragEvent<HTMLLabelElement>) => {
    stopAndPreventDefault(e);
    setDragOver(false);
  }, []);
  const handleDrop = useCallback(
    (e: DragEvent<HTMLLabelElement>) => {
      stopAndPreventDefault(e);
      setDragOver(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) onImage(file);
    },
    [onImage],
  );

  const handleFocus = useCallback(
    (_e: FocusEvent<HTMLLabelElement>) => {
      onFocusKind?.(kind);
    },
    [onFocusKind, kind],
  );
  const handleClick = useCallback(
    (_e: ReactMouseEvent<HTMLLabelElement>) => {
      onFocusKind?.(kind);
    },
    [onFocusKind, kind],
  );

  const handleClearClick = useCallback(
    (e: ReactMouseEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      onClear();
    },
    [onClear],
  );

  return (
    <label
      className={`${styles.dropzone} ${isDragOver ? styles.dragover : ''}`}
      htmlFor={inputId}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onFocus={handleFocus}
      onClick={handleClick}
      data-kind={kind}
    >
      <input
        id={inputId}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onImage(file);
          e.target.value = '';
        }}
      />
      <div className={styles.inner}>
        <div className={styles.iconBadge} aria-hidden>
          <svg viewBox="0 0 24 24" width="40" height="40" fill={icon.color}>
            <path d={icon.path} />
          </svg>
        </div>
        <div className={styles.label}>{icon.label}</div>
        <div className={styles.hint}>クリック / ドラッグ&ドロップ / 貼り付け</div>
        {image ? (
          <div className={styles.thumb}>
            <img src={image.src} alt={`選択済みの${icon.label}画像`} />
            <button
              type="button"
              className={styles.thumbClear}
              onClick={handleClearClick}
              aria-label={`${icon.label}をクリア`}
            >
              ×
            </button>
          </div>
        ) : null}
      </div>
    </label>
  );
}
