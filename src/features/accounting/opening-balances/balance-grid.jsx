import { accountingName } from '../accounting-i18n.js';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { editAmount, lineKey } from './opening-balances.utils';
import { Amount } from './opening-balance-ui';
const inputClass =
  'w-32 rounded-md border border-gray-200 bg-white px-3 py-2 text-left tabular-nums outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:bg-gray-50 disabled:text-gray-400';
export const BalanceCells = ({ line, disabled, onChange }) => {
  const { t } = useTranslation('accounting');
  return (
    <>
      {['openingDebit', 'openingCredit'].map((field) => (
        <td key={field} className="p-2">
          {disabled ? (
            <Amount value={line[field]} />
          ) : (
            <input
              aria-label={t('accounting:messages.opening', {
                v0:
                  field === 'openingDebit'
                    ? t('accounting:labels.debit')
                    : t('accounting:labels.credit'),
                v1: line.label ?? line.accountNameAr ?? '',
              })}
              dir="ltr"
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              autoComplete="off"
              className={inputClass}
              value={line[field] ?? ''}
              disabled={
                Number(
                  line[
                    field === 'openingDebit' ? 'openingCredit' : 'openingDebit'
                  ]
                ) > 0 || !line.accountID
              }
              onChange={(event) =>
                onChange(editAmount(line, field, event.target.value))
              }
              onBlur={() => {
                if (line[field] !== '' && line[field] != null)
                  onChange({
                    ...line,
                    [field]: Number(line[field]).toFixed(2),
                  });
              }}
            />
          )}
        </td>
      ))}
      <td className="p-2">
        {disabled ? (
          line.descriptionAr || '—'
        ) : (
          <input
            aria-label={t('accounting:messages.descriptionFor', {
              v0: line.label ?? '',
            })}
            className="min-w-48 rounded-md border border-gray-200 px-3 py-2 outline-none focus:border-primary"
            maxLength={1000}
            value={line.descriptionAr ?? ''}
            onChange={(event) =>
              onChange({
                ...line,
                descriptionAr: event.target.value,
              })
            }
          />
        )}
      </td>
    </>
  );
};
const BalanceGrid = ({
  rows,
  drafts,
  onChange,
  disabled,
  bank = false,
  general = false,
}) => {
  const { t } = useTranslation('accounting');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [level, setLevel] = useState('');
  const [page, setPage] = useState(1);
  const filtered = rows.filter(
    (row) =>
      (!search ||
        `${row.accountCode ?? ''} ${row.label ?? ''} ${row.accountNumber ?? ''}`
          .toLowerCase()
          .includes(search.toLowerCase())) &&
      (!type || String(row.accountType) === type) &&
      (!level || String(row.level) === level)
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 50));
  const current = Math.min(page, pages);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <input
          aria-label={t('accounting:labels.searchByCodeAndName')}
          placeholder={t('accounting:labels.searchByCodeOrName')}
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          className="min-w-60 rounded-lg border border-gray-200 px-3 py-2"
        />
        {general && (
          <>
            <select
              aria-label={t('accounting:labels.accountType')}
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-gray-200 px-3 py-2"
            >
              <option value="">{t('accounting:labels.allTypes')}</option>
              {[
                ...new Set(
                  rows
                    .map((row) => row.accountType)
                    .filter((value) => value != null)
                ),
              ].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <select
              aria-label={t('accounting:labels.accountLevel')}
              value={level}
              onChange={(event) => {
                setLevel(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-gray-200 px-3 py-2"
            >
              <option value="">{t('accounting:labels.allLevels')}</option>
              {[
                ...new Set(
                  rows.map((row) => row.level).filter((value) => value != null)
                ),
              ]
                .sort()
                .map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
            </select>
          </>
        )}
      </div>
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="w-full whitespace-nowrap text-start text-sm">
          <thead className="bg-primary text-white">
            <tr>
              {(bank
                ? [
                    t('accounting:labels.bank'),
                    t('accounting:labels.accountNumber'),
                    t('accounting:labels.currency'),
                    t('accounting:labels.exchangeRate'),
                  ]
                : [
                    t('accounting:labels.accountCode'),
                    t('accounting:labels.accountName'),
                    ...(general
                      ? [
                          t('accounting:labels.level'),
                          t('accounting:labels.accountType'),
                        ]
                      : []),
                  ]
              ).map((label) => (
                <th key={label} className="px-4 py-3">
                  {label}
                </th>
              ))}
              <th className="px-4 py-3">
                {t('accounting:labels.openingDebit')}
              </th>
              <th className="px-4 py-3">
                {t('accounting:labels.openingCredit')}
              </th>
              <th className="px-4 py-3">
                {t('accounting:labels.description')}
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice((current - 1) * 50, current * 50).map((row) => {
              const line = {
                ...row,
                ...drafts[lineKey(row)],
              };
              return (
                <tr
                  key={lineKey(row)}
                  className="border-t border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-4 py-3 font-mono">
                    {bank
                      ? accountingName(row, 'bankName') || '—'
                      : (row.accountCode ?? '—')}
                  </td>
                  <td className="px-4 py-3">
                    {bank ? row.accountNumber : row.label}
                  </td>
                  {bank ? (
                    <>
                      <td className="px-4 py-3">
                        {row.currencyCode ??
                          row.currencyName ??
                          row.currencyID ??
                          '—'}
                      </td>
                      <td className="px-4 py-3">
                        <Amount value={row.exchangeRate} />
                      </td>
                    </>
                  ) : (
                    general && (
                      <>
                        <td className="px-4 py-3">{row.level ?? '—'}</td>
                        <td className="px-4 py-3">{row.accountType ?? '—'}</td>
                      </>
                    )
                  )}
                  <BalanceCells
                    line={line}
                    disabled={
                      disabled || !row.accountID || (bank && !row.bankAccountID)
                    }
                    onChange={onChange}
                  />
                </tr>
              );
            })}
            {!filtered.length && (
              <tr>
                <td colSpan={7} className="p-10 text-center text-gray-500">
                  {t(
                    'accounting:labels.noMatchingAccountsAreAvailableForEntry'
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center gap-3 text-sm">
          <button
            type="button"
            disabled={current === 1}
            onClick={() => setPage(current - 1)}
            className="rounded-lg border px-3 py-2 disabled:opacity-40"
          >
            {t('accounting:labels.previous')}
          </button>
          <span>
            {t('accounting:labels.page')}
            {current} {t('accounting:labels.of')} {pages}
          </span>
          <button
            type="button"
            disabled={current === pages}
            onClick={() => setPage(current + 1)}
            className="rounded-lg border px-3 py-2 disabled:opacity-40"
          >
            {t('accounting:labels.next')}
          </button>
        </div>
      )}
      {!disabled && (
        <p className="text-xs text-gray-500">
          {t('accounting:messages.useTabToMoveBetweenCellsClearTheDebit')}
        </p>
      )}
    </div>
  );
};
export default BalanceGrid;
