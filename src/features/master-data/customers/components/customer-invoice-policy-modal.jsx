import { useTranslation as useMasterDataTranslation } from 'react-i18next';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ConfirmModal from '../../../../shared/ui/modal';
import FormInput from '../../../../shared/ui/input';
import { getCustomerAccounts } from '../api/customers.api';
import { buildInvoicePolicyOptions } from '../utils/invoice-policy-options';
const CustomerInvoicePolicyModal = ({ customerId, onClose, onSelect }) => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  const [customerPolicyID, setCustomerPolicyID] = useState('');
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['customerAccounts', 'invoice-policies', String(customerId)],
    queryFn: () =>
      getCustomerAccounts({
        customerId: Number(customerId),
      }),
  });
  const policies = buildInvoicePolicyOptions(data?.items);
  const selectedPolicy = policies.find(
    (policy) => policy.value === customerPolicyID
  );
  return (
    <ConfirmModal
      isOpen
      onClose={onClose}
      onConfirm={() =>
        selectedPolicy &&
        onSelect({
          customerPolicyID: Number(selectedPolicy.value),
          accountCode: selectedPolicy.accountCode,
          name: selectedPolicy.label,
        })
      }
      title={dataT('labels.selectInvoicePolicy')}
      description={dataT('labels.selectThePolicyToUseForTheInvoice')}
      confirmText={dataT('labels.continueToCreateInvoice')}
      confirmClassName="bg-primary hover:bg-primary/90"
      disabled={isFetching || isError || !selectedPolicy}
    >
      <div className="mt-4">
        {isLoading ? (
          <p role="status" className="text-sm text-gray-500">
            {dataT('labels.loadingPolicies')}
          </p>
        ) : isError ? (
          <div role="alert" className="space-y-2 text-sm text-red-600">
            <p>{dataT('labels.unableToLoadCustomerPolicies')}</p>
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="underline disabled:opacity-50"
            >
              {dataT('labels.retry')}
            </button>
          </div>
        ) : policies.length === 0 ? (
          <p role="status" className="text-sm text-gray-500">
            {dataT('labels.noPoliciesAreAvailableToCreateAnInvoiceForThis')}
          </p>
        ) : (
          <FormInput
            id="invoice-customer-policy"
            as="select"
            label={dataT('labels.policy')}
            placeholder={dataT('labels.selectPolicy')}
            value={customerPolicyID}
            onChange={(event) => setCustomerPolicyID(event.target.value)}
          >
            <option value="">{dataT('labels.selectPolicy')}</option>
            {policies.map((policy) => (
              <option key={policy.value} value={policy.value}>
                {policy.label}
              </option>
            ))}
          </FormInput>
        )}
      </div>
    </ConfirmModal>
  );
};
export default CustomerInvoicePolicyModal;
