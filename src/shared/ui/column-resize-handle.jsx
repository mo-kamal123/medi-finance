import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

export const MIN_COLUMN_WIDTH = 100;
export const MAX_COLUMN_WIDTH = 1000;
export const DEFAULT_COLUMN_WIDTH = 180;
const clamp = (width) =>
  Math.max(MIN_COLUMN_WIDTH, Math.min(MAX_COLUMN_WIDTH, Math.round(width)));

const ColumnResizeHandle = ({ label, width, onResize }) => {
  const { t } = useTranslation('table');
  const drag = useRef(null);
  const finish = (event) => {
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return (
    <button
      type="button"
      role="separator"
      aria-orientation="vertical"
      aria-label={t('resizeColumn', { label })}
      aria-valuemin={MIN_COLUMN_WIDTH}
      aria-valuemax={MAX_COLUMN_WIDTH}
      aria-valuenow={width}
      title={t('resizeHint')}
      className="absolute inset-y-0 z-10 w-3 cursor-col-resize touch-none select-none hover:bg-white/25 focus-visible:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
      style={{ insetInlineEnd: 0 }}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={() => onResize(DEFAULT_COLUMN_WIDTH)}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        const rtl =
          getComputedStyle(event.currentTarget.closest('table')).direction ===
          'rtl';
        drag.current = {
          pointerId: event.pointerId,
          x: event.clientX,
          width,
          rtl,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start || start.pointerId !== event.pointerId) return;
        const delta = (event.clientX - start.x) * (start.rtl ? -1 : 1);
        onResize(clamp(start.width + delta));
      }}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
      onKeyDown={(event) => {
        const rtl =
          getComputedStyle(event.currentTarget.closest('table')).direction ===
          'rtl';
        const step = event.shiftKey ? 40 : 10;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          const direction =
            (event.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1);
          onResize(clamp(width + direction * step));
        } else if (event.key === 'Home') {
          event.preventDefault();
          onResize(MIN_COLUMN_WIDTH);
        } else if (event.key === 'End') {
          event.preventDefault();
          onResize(MAX_COLUMN_WIDTH);
        }
      }}
    />
  );
};

export default ColumnResizeHandle;
