import { transactionName } from '../../transactions-i18n.js';
import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { Search, Trash2 } from 'lucide-react';
import { Controller } from 'react-hook-form';
import DateInput from '../../../../shared/ui/date-input';
import AccountSearchSelect from './account-search-select';
import PartySearchSelect from '../../../../shared/ui/party-search-select';
import CostCenterSearchSelect from '../../../../shared/ui/cost-center-search-select';
import {
  journalEntryInputClass,
  journalEntryFlexInputClass,
} from '../utils/journal-entry.utils';

// Scrollable table view listing all entry detail rows with totals footer
const JournalEntryDetailsTable = ({
  fields,
  control,
  errors,
  register,
  remove,
  readOnly,
  watchedDetails,
  handleAmountChange,
  handleCustomerChange,
  handleSupplierChange,
  handleLoadInvoiceDetails,
  totalDebit,
  totalCredit,
}) => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  return (
    <div className="max-w-full overflow-x-auto">
      <table
        className={`min-w-max overflow-hidden rounded-lg border border-gray-200 text-sm ${readOnly ? 'w-full table-auto [&_th]:whitespace-nowrap [&_td]:whitespace-nowrap' : ''}`}
      >
        <thead className="bg-primary/90 text-white">
          <tr>
            <th className="p-3 text-start">{transactionT('labels.debit')}</th>
            <th className="p-3 text-start">{transactionT('labels.credit')}</th>
            <th className="p-3 text-start">{transactionT('labels.account')}</th>
            <th className="p-3 text-start">
              {transactionT('labels.costCenter')}
            </th>
            <th className="p-3 text-start">
              {transactionT('labels.party212')}
            </th>
            <th className="p-3 text-start">
              {transactionT('labels.description')}
            </th>
            <th className="p-3 text-start">
              {transactionT('labels.recordDate')}
            </th>
            <th className="p-3 text-start">
              {transactionT('labels.documentNumber')}
            </th>
            {!readOnly ? (
              <th className="p-3 text-start">
                {transactionT('labels.invoiceNumber215')}
              </th>
            ) : null}
            {!readOnly ? <th></th> : null}
          </tr>
        </thead>
        <tbody>
          {fields.map((field, index) => {
            const rowErrors = errors?.details?.[index] || {};
            const row = {
              ...field,
              ...watchedDetails[index],
            };
            if (readOnly) {
              const values = [
                Number(row.debitAmount || 0).toFixed(2),
                Number(row.creditAmount || 0).toFixed(2),
                [
                  row.accountCode,
                  transactionName(row, 'accountName') ||
                    row.accountName ||
                    row.accountNameEn,
                ]
                  .filter(Boolean)
                  .join(' - ') || '-',
                [
                  row.costCenterCode,
                  transactionName(row, 'costCenterName') ||
                    row.costCenterNameEn,
                ]
                  .filter(Boolean)
                  .join(' - ') || '-',
                row.supplierID
                  ? transactionName(row, 'supplierName') ||
                    row.supplierName ||
                    row.supplierNameEn ||
                    row.supplierID
                  : transactionName(row, 'customerName') ||
                    row.customerName ||
                    row.customerNameEn ||
                    transactionName(row, 'supplierName') ||
                    row.supplierName ||
                    row.supplierNameEn ||
                    '-',
                row.description || '-',
                row.recordDate || '-',
                row.documentNumber || '-',
              ];
              return (
                <tr
                  key={field.id}
                  className="border-b border-gray-200 even:bg-gray-50/40"
                >
                  {values.map((value, columnIndex) => (
                    <td
                      key={columnIndex}
                      className={`px-3 py-3 align-middle text-start ${columnIndex < 2 ? 'tabular-nums' : ''}`}
                    >
                      <input
                        type="text"
                        value={value}
                        readOnly
                        aria-label={
                          [
                            transactionT('labels.debit'),
                            transactionT('labels.credit'),
                            transactionT('labels.account'),
                            transactionT('labels.costCenter'),
                            transactionT('labels.party212'),
                            transactionT('labels.description'),
                            transactionT('labels.recordDate'),
                            transactionT('labels.documentNumber'),
                          ][columnIndex]
                        }
                        title={String(value)}
                        size={Math.max(String(value).length + 2, 8)}
                        className={`${journalEntryInputClass} h-10 overflow-hidden leading-normal`}
                        style={{
                          width: 'auto',
                          minWidth: '100%',
                        }}
                      />
                    </td>
                  ))}
                </tr>
              );
            }
            return (
              <tr key={field.id} className="align-top border border-gray-200">
                <td className="min-w-30 p-2">
                  <Controller
                    name={`details.${index}.debitAmount`}
                    control={control}
                    render={({ field: f }) => (
                      <input
                        type="number"
                        placeholder={transactionT('labels.debitAmount')}
                        value={f.value ?? ''}
                        onChange={(e) =>
                          handleAmountChange(
                            index,
                            'debitAmount',
                            e.target.value
                          )
                        }
                        readOnly={readOnly}
                        className={journalEntryInputClass}
                      />
                    )}
                  />
                  {rowErrors.debitAmount?.message ? (
                    <p className="mt-1 text-xs text-red-500">
                      {rowErrors.debitAmount.message}
                    </p>
                  ) : null}
                </td>

                <td className="min-w-30 p-2">
                  <Controller
                    name={`details.${index}.creditAmount`}
                    control={control}
                    render={({ field: f }) => (
                      <input
                        type="number"
                        placeholder={transactionT('labels.creditAmount')}
                        value={f.value ?? ''}
                        onChange={(e) =>
                          handleAmountChange(
                            index,
                            'creditAmount',
                            e.target.value
                          )
                        }
                        readOnly={readOnly}
                        className={journalEntryInputClass}
                      />
                    )}
                  />
                </td>

                <td className="min-w-70 p-2">
                  <Controller
                    name={`details.${index}.accountID`}
                    control={control}
                    render={({ field: f }) => (
                      <AccountSearchSelect
                        fitContent
                        unlockedOnly
                        value={f.value ?? ''}
                        onChange={f.onChange}
                        disabled={readOnly}
                        error={rowErrors.accountID?.message}
                      />
                    )}
                  />
                </td>

                <td className="min-w-60 p-2">
                  <Controller
                    name={`details.${index}.costCenterID`}
                    control={control}
                    render={({ field: f }) => (
                      <CostCenterSearchSelect
                        value={f.value ?? ''}
                        onChange={f.onChange}
                        disabled={readOnly}
                      />
                    )}
                  />
                </td>

                <td className="min-w-60 p-2">
                  <Controller
                    name={`details.${index}.customerID`}
                    control={control}
                    render={({ field: f }) => (
                      <PartySearchSelect
                        type="all"
                        customerSearchSource="accounts"
                        customerPolicyID={row.customerPolicyID || null}
                        error={
                          rowErrors.customerID?.message ||
                          rowErrors.customerPolicyID?.message
                        }
                        partyType={row.supplierID ? 'supplier' : 'customer'}
                        value={row.supplierID || f.value || ''}
                        selectedOption={{
                          value: row.supplierID || f.value || '',
                          label: row.supplierID
                            ? transactionName(row, 'supplierName') ||
                              row.supplierName ||
                              row.supplierNameEn
                            : transactionName(row, 'customerName') ||
                              row.customerName ||
                              row.customerNameEn,
                        }}
                        onChange={(e) => {
                          const {
                            value,
                            entityName,
                            partyType,
                            customerPolicyID,
                          } = e.target;
                          if (!value) {
                            handleCustomerChange(index, '', '');
                            handleSupplierChange(index, '', '');
                          } else if (partyType === 'supplier') {
                            handleSupplierChange(index, value, entityName);
                          } else {
                            handleCustomerChange(
                              index,
                              value,
                              entityName,
                              customerPolicyID
                            );
                          }
                        }}
                        disabled={readOnly}
                      />
                    )}
                  />
                </td>

                <td className="min-w-45 p-2">
                  <input
                    type="text"
                    {...register(`details.${index}.description`)}
                    placeholder={transactionT(
                      'labels.enterADescriptionForTheRow'
                    )}
                    readOnly={readOnly}
                    className={journalEntryInputClass}
                  />
                </td>

                <td className="min-w-40 p-2">
                  <Controller
                    name={`details.${index}.recordDate`}
                    control={control}
                    render={({ field: f }) => (
                      <DateInput
                        value={f.value ?? ''}
                        onChange={(e) => f.onChange(e.target.value)}
                        readOnly={readOnly}
                      />
                    )}
                  />
                </td>

                <td className="min-w-40 p-2">
                  <input
                    type="text"
                    {...register(`details.${index}.documentNumber`)}
                    placeholder={transactionT('labels.enterTheDocumentNumber')}
                    readOnly={readOnly}
                    className={journalEntryInputClass}
                  />
                </td>

                <td className="min-w-55 p-2">
                  <div className="relative">
                    <input
                      type="text"
                      {...register(`details.${index}.invoiceNumber`)}
                      placeholder={transactionT('labels.enterTheInvoiceNumber')}
                      readOnly={readOnly}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleLoadInvoiceDetails(index);
                        }
                      }}
                      className={`${journalEntryFlexInputClass} pe-10!`}
                    />
                    {!readOnly ? (
                      <button
                        type="button"
                        onClick={() => handleLoadInvoiceDetails(index)}
                        className="absolute end-5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md bg-main text-white"
                      >
                        <Search size={14} />
                      </button>
                    ) : null}
                  </div>
                </td>

                <td className="p-2 text-center">
                  {!readOnly ? (
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      className="text-red-400 mt-1 rounded-xl"
                    >
                      <Trash2 />
                    </button>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot className="bg-gray-50 font-semibold">
          <tr>
            <td className="p-3 text-green-600">{totalDebit.toFixed(2)}</td>
            <td className="p-3 text-red-600">{totalCredit.toFixed(2)}</td>
            <td colSpan={readOnly ? 6 : 8} className="p-3" />
          </tr>
        </tfoot>
      </table>
    </div>
  );
};
export default JournalEntryDetailsTable;
