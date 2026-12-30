import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import './table-scroll-area.css';

const TableScrollArea = ({ children, showTopScrollbar = false }) => {
  const { t, i18n } = useTranslation('table');
  const direction = i18n.dir();
  const top = useRef(null);
  const bottom = useRef(null);
  const [contentWidth, setContentWidth] = useState(0);

  useLayoutEffect(() => {
    // Both scrollbars start at the first column after a direction change.
    if (top.current) top.current.scrollLeft = 0;
    if (bottom.current) bottom.current.scrollLeft = 0;
  }, [direction]);

  useLayoutEffect(() => {
    if (!showTopScrollbar || !bottom.current) return;
    const scroller = bottom.current;
    const measure = () => setContentWidth(scroller.scrollWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(scroller);
    if (scroller.firstElementChild)
      observer.observe(scroller.firstElementChild);
    measure();
    return () => observer.disconnect();
  }, [showTopScrollbar]);

  useLayoutEffect(() => {
    if (showTopScrollbar && top.current && bottom.current)
      top.current.scrollLeft = bottom.current.scrollLeft;
  }, [showTopScrollbar, contentWidth, direction]);

  const syncScroll = (event, target) => {
    if (
      target.current &&
      target.current.scrollLeft !== event.currentTarget.scrollLeft
    )
      target.current.scrollLeft = event.currentTarget.scrollLeft;
  };

  return (
    <div dir={direction} className="min-w-0 max-w-full space-y-2">
      {showTopScrollbar && (
        <div
          ref={top}
          role="region"
          aria-label={t('topScrollbar')}
          tabIndex={0}
          className="table-scrollbar rounded-md focus-visible:outline-2 focus-visible:outline-primary"
          onScroll={(event) => syncScroll(event, bottom)}
        >
          <div aria-hidden="true" style={{ width: contentWidth, height: 1 }} />
        </div>
      )}
      <div
        ref={bottom}
        role={showTopScrollbar ? 'region' : undefined}
        aria-label={showTopScrollbar ? t('bottomScrollbar') : undefined}
        tabIndex={showTopScrollbar ? 0 : undefined}
        className={`${showTopScrollbar ? 'table-scrollbar' : 'overflow-x-auto'} rounded-xl bg-white focus-visible:outline-2 focus-visible:outline-primary`}
        onScroll={
          showTopScrollbar ? (event) => syncScroll(event, top) : undefined
        }
      >
        {children}
      </div>
    </div>
  );
};

export default TableScrollArea;
