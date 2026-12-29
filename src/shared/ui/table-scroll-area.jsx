import { useLayoutEffect, useRef, useState } from 'react';
import './table-scroll-area.css';

const TableScrollArea = ({ children, showTopScrollbar = false }) => {
  const top = useRef(null);
  const bottom = useRef(null);
  const [contentWidth, setContentWidth] = useState(0);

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
  }, [showTopScrollbar, contentWidth]);

  const syncScroll = (event, target) => {
    if (
      target.current &&
      target.current.scrollLeft !== event.currentTarget.scrollLeft
    )
      target.current.scrollLeft = event.currentTarget.scrollLeft;
  };

  return (
    <div className="min-w-0 max-w-full space-y-2">
      {showTopScrollbar && (
        <div
          ref={top}
          role="region"
          aria-label="شريط تمرير الجدول العلوي"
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
        aria-label={
          showTopScrollbar ? 'الجدول وشريط التمرير السفلي' : undefined
        }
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
