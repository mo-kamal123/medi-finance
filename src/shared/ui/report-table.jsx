import { Children, cloneElement, isValidElement } from 'react';
import { useTranslation } from 'react-i18next';
import Table from './table';
import {
  arabicReportHeader,
  arabicReportValue,
  isTechnicalReportField,
  reportColumnGroups,
} from '../utils/report-presentation';

const localizedNode = (node, field) => {
  if (typeof node === 'string') return arabicReportValue(node, field);
  if (Array.isArray(node))
    return Children.map(node, (child) => localizedNode(child, field));
  if (isValidElement(node) && node.props.children != null)
    return cloneElement(
      node,
      {},
      Children.map(node.props.children, (child) => localizedNode(child, field))
    );
  return node;
};

const ReportTable = ({
  columns = [],
  data = [],
  footer,
  showAllColumns = false,
  presentationLanguage = 'ar',
  ...props
}) => {
  const { t } = useTranslation('table');
  const presentHeader =
    presentationLanguage === 'en' ? (value) => value : arabicReportHeader;
  const presentValue =
    presentationLanguage === 'en'
      ? (value) => (value == null || value === '' ? '—' : value)
      : arabicReportValue;
  const usable = columns.filter(
    (column) => !isTechnicalReportField(column.key, data[0])
  );
  const { primary, secondary } = reportColumnGroups(
    usable.map((column) => column.key)
  );
  // A static footer has fixed cell positions; preserve its columns and totals.
  const fixedFooter = footer != null && typeof footer !== 'function';
  const renderValue = (column, row, index, extra) =>
    column.type === 'custom'
      ? presentationLanguage === 'en'
        ? column.render(row, index, extra)
        : localizedNode(column.render(row, index, extra), column.key)
      : presentValue(row[column.key], column.key);
  const shown = (
    fixedFooter || showAllColumns
      ? usable
      : usable.filter((column) => primary.includes(column.key))
  ).map((column) => ({
    ...column,
    header: presentHeader(column.header),
    type: 'custom',
    render: (row, index, extra) => renderValue(column, row, index, extra),
  }));
  if (!fixedFooter && !showAllColumns && secondary.length)
    shown.push({
      key: 'reportDetails',
      header: t('details'),
      type: 'custom',
      render: (row, index, extra) => (
        <details
          className="min-w-56 text-start"
          onClick={(event) => event.stopPropagation()}
        >
          <summary className="cursor-pointer font-medium text-primary">
            {t('showDetails')}
          </summary>
          <dl className="mt-3 space-y-3">
            {usable
              .filter((column) => secondary.includes(column.key))
              .map((column) => (
                <div key={column.key}>
                  <dt className="text-xs text-gray-500">
                    {presentHeader(column.header)}
                  </dt>
                  <dd className="mt-1">
                    {renderValue(column, row, index, extra)}
                  </dd>
                </div>
              ))}
          </dl>
        </details>
      ),
    });
  return (
    <Table
      {...props}
      key={shown.map((column) => column.key).join('|')}
      columns={shown}
      data={data}
      footer={footer}
    />
  );
};

export default ReportTable;
