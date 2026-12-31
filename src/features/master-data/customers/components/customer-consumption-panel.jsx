import { useTranslation as useMasterDataTranslation } from 'react-i18next';
import { masterDataName } from '../../master-data-i18n.js';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import DateInput from '../../../../shared/ui/date-input';
import AdditionalFilters from '../../../../shared/ui/additional-filters';
import FormInput from '../../../../shared/ui/input';
import { exportCustomerConsumption } from '../api/customers.api';
import { useCustomerPolicies } from '../hooks/customers.queries';
const CustomerConsumptionPanel = ({ customerId, isWithWataniya = true }) => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  const {
    data: policies = [],
    isPending: isLoadingPolicies,
    isError: hasPolicyError,
    refetch,
  } = useCustomerPolicies(customerId, isWithWataniya);
  const [policyId, setPolicyId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [includeCanceledWithoutClaim, setIncludeCanceledWithoutClaim] =
    useState(false);
  const {
    mutate,
    isPending: isExporting,
    isError: hasExportError,
  } = useMutation({
    mutationFn: async (params) => {
      const blob = await exportCustomerConsumption(params);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `customer-${params.customerId}-consumption.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    },
  });
  const selectedPolicy = policies.find(
    (policy) => String(policy.policyId) === policyId
  );
  const hasInvalidDateRange = Boolean(from && to && from > to);
  const canExport = selectedPolicy && from && to && !hasInvalidDateRange;
  const exportPolicy = (policy, fromDate, toDate) => {
    mutate({
      customerId: Number(policy.customerID ?? customerId),
      policyId: policy.policyId,
      from: fromDate,
      to: toDate,
      includeCanceledWithoutClaim,
    });
  };
  const selectPolicy = (event) => {
    const value = event.target.value;
    const policy = policies.find((item) => String(item.policyId) === value);
    setPolicyId(value);
    const fromDate = policy?.startDate?.slice(0, 10) ?? '';
    const toDate = policy?.endDate?.slice(0, 10) ?? '';
    setFrom(fromDate);
    setTo(toDate);
  };
  const handleExport = (event) => {
    event.preventDefault();
    if (!canExport || isExporting) return;
    exportPolicy(selectedPolicy, from, to);
  };
  if (isLoadingPolicies)
    return <p role="status">{dataT('labels.loadingPolicies')}</p>;
  if (hasPolicyError) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p role="alert" className="text-red-600">
          {dataT('labels.unableToLoadPolicies')}
        </p>
        <button
          type="button"
          onClick={() => refetch()}
          className="font-medium text-primary"
        >
          {dataT('labels.retry')}
        </button>
      </div>
    );
  }
  if (policies.length === 0)
    return (
      <p className="text-gray-500">{dataT('labels.noPoliciesAvailable')}</p>
    );
  return (
    <form onSubmit={handleExport} className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <FormInput
          id="consumption-policy"
          as="select"
          label={dataT('labels.policy')}
          placeholder={dataT('labels.selectPolicy')}
          value={policyId}
          onChange={selectPolicy}
          disabled={isExporting}
          containerClass="md:col-span-2"
          required
        >
          {policies.map((policy) => (
            <option key={policy.policyId} value={policy.policyId}>
              {masterDataName(policy, 'displayName')}
            </option>
          ))}
        </FormInput>
        <DateInput
          id="consumption-from"
          label={dataT('labels.fromDate')}
          value={from}
          onChange={(event) => setFrom(event.target.value)}
          required
        />
        <DateInput
          id="consumption-to"
          label={dataT('labels.toDate')}
          value={to}
          onChange={(event) => setTo(event.target.value)}
          error={
            hasInvalidDateRange
              ? dataT('labels.theEndDateMustNotBeBeforeTheStartDate')
              : undefined
          }
          required
        />
      </div>
      <AdditionalFilters>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={includeCanceledWithoutClaim}
            onChange={(event) =>
              setIncludeCanceledWithoutClaim(event.target.checked)
            }
          />
          {dataT('labels.includeCancelledCasesWithoutAClaim')}
        </label>
      </AdditionalFilters>
      <button
        type="submit"
        disabled={!canExport || isExporting}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-white disabled:opacity-50"
      >
        <Download size={16} />
        {isExporting
          ? dataT('labels.downloadingFile')
          : dataT('labels.downloadExcelFile')}
      </button>
      {hasExportError && (
        <p role="alert" className="text-red-600">
          {dataT('labels.unableToDownloadTheConsumptionFile')}
        </p>
      )}
    </form>
  );
};
export default CustomerConsumptionPanel;
