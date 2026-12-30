import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Trash2, Columns3, Check, RotateCcw } from 'lucide-react';
import { createPortal } from 'react-dom';
import Spinner from './spinner';
import SearchableSelect from './searchable-select';
import TableScrollArea from './table-scroll-area';
import { formatDisplayValue } from '../utils/formatters';
import ColumnResizeHandle, {
  DEFAULT_COLUMN_WIDTH,
} from './column-resize-handle';

const Table = ({
  columns = [],
  data = [],
  loading = false,
  onChange,
  onDelete,
  footer,
  onRowClick,
  emptyMessage,
  extraRenderArg,
  showColumnPicker = true,
  tableClassName = '',
  resizableColumns = false,
  showTopScrollbar = false,
}) => {
  const { t, i18n } = useTranslation('table');
  const direction = i18n.dir();
  const [columnWidths, setColumnWidths] = useState({});
  const [showColPicker, setShowColPicker] = useState(false);
  const pickerBtnRef = useRef(null);
  const [dropdownStyle, setDropdownStyle] = useState(null);
  useLayoutEffect(() => {
    if (!showColPicker || !pickerBtnRef.current) return;
    const updatePosition = () => {
      const rect = pickerBtnRef.current.getBoundingClientRect();
      const width = Math.min(256, window.innerWidth - 32);
      const left = direction === 'rtl' ? rect.left : rect.right - width;
      setDropdownStyle({
        position: 'fixed',
        top: rect.bottom + 8,
        left: Math.max(16, Math.min(left, window.innerWidth - width - 16)),
        width,
        zIndex: 9999,
      });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [showColPicker, direction]);
  const hasActions = !!onDelete;
  const nonActionColumns = hasActions ? columns.slice(0, -1) : columns;

  const storageKey = useMemo(
    () => `mfc-table-cols:${columns.map((col) => col.header).join('|')}`,
    [columns]
  );

  const [hiddenCols, setHiddenCols] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw);
        const hidden = new Set(
          Array.isArray(saved)
            ? saved.filter(
                (index) =>
                  Number.isInteger(index) &&
                  index >= 0 &&
                  index < nonActionColumns.length
              )
            : []
        );
        if (
          nonActionColumns.length > 0 &&
          nonActionColumns.every((_, index) => hidden.has(index))
        ) {
          hidden.delete(0);
        }
        return hidden;
      }
    } catch {
      /* ignore */
    }
    return new Set();
  });

  const visibleSelectableCount = nonActionColumns.filter(
    (_, index) => !hiddenCols.has(index)
  ).length;
  const visibleColumns = columns.filter(
    (_, i) =>
      !showColumnPicker ||
      !hiddenCols.has(i) ||
      (hasActions && i === columns.length - 1)
  );
  const colSpan = visibleColumns.length + (hasActions ? 1 : 0);
  const widthOf = (column, index) =>
    columnWidths[column.key ?? index] ?? DEFAULT_COLUMN_WIDTH;
  const tableWidth = visibleColumns.reduce(
    (total, column, index) => total + widthOf(column, index),
    hasActions ? 48 : 0
  );

  const toggleCol = (index) => {
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        if (
          nonActionColumns.filter((_, columnIndex) => !prev.has(columnIndex))
            .length <= 1
        )
          return prev;
        next.add(index);
      }
      try {
        localStorage.setItem(storageKey, JSON.stringify([...next]));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const resetColumns = () => {
    setHiddenCols(new Set());
    try {
      localStorage.removeItem(storageKey);
    } catch {
      /* Column reset still works when storage is unavailable. */
    }
  };

  const openPicker = () => {
    setShowColPicker(true);
  };

  const closePicker = () => {
    setShowColPicker(false);
    setDropdownStyle(null);
  };

  const footerContent =
    typeof footer === 'function' ? footer(visibleColumns) : footer;

  return (
    <div dir={direction} className="relative space-y-2">
      {showColumnPicker && (
        <div className="flex justify-end">
          <button
            ref={pickerBtnRef}
            type="button"
            onClick={() => (showColPicker ? closePicker() : openPicker())}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-600 transition-colors hover:border-primary/40 hover:text-primary"
            title={t('toggleColumns')}
            aria-expanded={showColPicker}
          >
            <Columns3 size={16} />
            <span>{t('columns')}</span>
          </button>
        </div>
      )}

      {showColumnPicker && showColPicker && dropdownStyle
        ? createPortal(
            <>
              <div className="fixed inset-0 z-9998" onClick={closePicker} />
              <div
                dir={direction}
                style={dropdownStyle}
                className="w-64 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                  <p className="text-sm font-semibold text-gray-800">
                    {t('columns')}
                  </p>
                  <button
                    type="button"
                    onClick={resetColumns}
                    title={t('resetColumns')}
                    aria-label={t('resetColumns')}
                    className="rounded-md p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-primary"
                  >
                    <RotateCcw size={16} />
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto p-2">
                  {nonActionColumns.map((col, index) => {
                    const isVisible = !hiddenCols.has(index);
                    return (
                      <button
                        key={index}
                        type="button"
                        disabled={isVisible && visibleSelectableCount <= 1}
                        aria-pressed={isVisible}
                        onClick={() => toggleCol(index)}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-start text-sm transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            isVisible
                              ? 'border-primary bg-primary text-white'
                              : 'border-gray-300 bg-white'
                          }`}
                        >
                          {isVisible ? <Check size={12} /> : null}
                        </span>
                        <span
                          className={
                            isVisible ? 'text-gray-800' : 'text-gray-400'
                          }
                        >
                          {col.header}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>,
            document.body
          )
        : null}

      <TableScrollArea showTopScrollbar={showTopScrollbar}>
        <table
          style={
            resizableColumns
              ? { tableLayout: 'fixed', width: tableWidth }
              : undefined
          }
          className={`w-full table-auto overflow-x-auto rounded-xl border-collapse text-sm ${tableClassName}`}
        >
          {resizableColumns && (
            <colgroup>
              {visibleColumns.map((column, index) => (
                <col
                  key={column.key ?? index}
                  style={{ width: widthOf(column, index) }}
                />
              ))}
              {hasActions && <col style={{ width: 48 }} />}
            </colgroup>
          )}
          <thead className="bg-primary text-white">
            <tr>
              {visibleColumns.map((col, index) => (
                <th
                  key={index}
                  scope="col"
                  className={`p-3 ${columnAlignment(col)} font-semibold ${resizableColumns ? 'relative border border-gray-200' : ''}`}
                >
                  {resizableColumns ? (
                    <>
                      <span className="block truncate px-2">{col.header}</span>
                      <ColumnResizeHandle
                        label={
                          typeof col.header === 'string'
                            ? col.header
                            : index + 1
                        }
                        width={widthOf(col, index)}
                        onResize={(width) =>
                          setColumnWidths((previous) => ({
                            ...previous,
                            [col.key ?? index]: width,
                          }))
                        }
                      />
                    </>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
              {hasActions ? <th className="border border-gray-200" /> : null}
            </tr>
          </thead>
          <tbody className="sub-font">
            {loading ? (
              <tr>
                <td colSpan={colSpan} className="border border-gray-200 p-6">
                  <div className="flex items-center justify-center gap-3 text-gray-500">
                    <Spinner size="md" />
                    <span className="font-medium">{t('loading')}</span>
                  </div>
                </td>
              </tr>
            ) : data.length > 0 ? (
              data.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  onClick={(event) => {
                    // Action buttons (view/delete/...) inside the row handle
                    // their own clicks — don't also trigger row navigation.
                    if (event.target.closest?.('button, a')) return;
                    onRowClick?.(row);
                  }}
                  className={`even:bg-gray-50/40 transition-colors hover:bg-gray-50 ${onRowClick ? 'cursor-pointer' : ''}`}
                >
                  {visibleColumns.map((col, colIndex) => {
                    return (
                      <td
                        key={colIndex}
                        className={`border border-gray-200 p-3 align-middle ${columnAlignment(col)} ${resizableColumns ? 'overflow-hidden text-ellipsis' : ''}`}
                      >
                        {withEmptyCellPlaceholder(
                          renderCell(
                            col,
                            row,
                            rowIndex,
                            onChange,
                            extraRenderArg
                          )
                        )}
                      </td>
                    );
                  })}

                  {onDelete ? (
                    <td className="border border-gray-200 p-3 text-center">
                      <button
                        type="button"
                        aria-label={t('deleteRow', { number: rowIndex + 1 })}
                        onClick={() => onDelete(rowIndex)}
                        className="text-red-500 transition-colors hover:text-red-700"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan={colSpan}
                  className="border border-gray-200 p-6 text-center text-gray-400"
                >
                  {emptyMessage ?? t('empty')}
                </td>
              </tr>
            )}
          </tbody>
          {footerContent ? (
            <tfoot className="bg-gray-50 font-semibold">{footerContent}</tfoot>
          ) : null}
        </table>
      </TableScrollArea>
    </div>
  );
};

// Logical alignment follows the language; columns can opt into center/end alignment.
const columnAlignment = (column) =>
  ({ start: 'text-start', center: 'text-center', end: 'text-end' })[
    column.align
  ] ?? 'text-start';

const withEmptyCellPlaceholder = (content) => {
  if (
    content == null ||
    typeof content === 'boolean' ||
    (typeof content === 'string' && content.trim() === '')
  ) {
    return '-';
  }
  return content;
};

const renderCell = (col, row, rowIndex, onChange, extraRenderArg) => {
  switch (col.type) {
    case 'select':
      return (
        <SearchableSelect
          value={row[col.key] || ''}
          onChange={(e) => onChange(rowIndex, col.key, e.target.value)}
          options={col.options || []}
        />
      );

    case 'number':
      return (
        <input
          type="number"
          value={row[col.key] || ''}
          onChange={(e) => onChange(rowIndex, col.key, e.target.value)}
          className="w-full rounded-lg border border-gray-200 px-3 py-2"
        />
      );

    case 'text':
      return (
        <input
          type="text"
          value={row[col.key] || ''}
          onChange={(e) => onChange(rowIndex, col.key, e.target.value)}
          className="w-full rounded-lg border border-gray-200 px-3 py-2"
        />
      );

    case 'custom':
      return col.render(row, rowIndex, extraRenderArg);

    default:
      return formatDisplayValue(row[col.key]);
  }
};

export default Table;
