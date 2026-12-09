import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import ConfirmModal from '../../../../shared/ui/modal';
import FormInput from '../../../../shared/ui/input';
import { getCustomerAccounts } from '../api/customers.api';
import { buildInvoicePolicyOptions } from '../utils/invoice-policy-options';

const CustomerInvoicePolicyModal = ({ customerId, onClose, onSelect }) => {
  const [customerPolicyID, setCustomerPolicyID] = useState('');
  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['customerAccounts', 'invoice-policies', String(customerId)],
    queryFn: () => getCustomerAccounts({ customerId: Number(customerId) }),
  });
  const policies = buildInvoicePolicyOptions(data?.items);
  const selectedPolicy = policies.find((policy) => policy.value === customerPolicyID);

  return (
    <ConfirmModal
      isOpen
      onClose={onClose}
      onConfirm={() => selectedPolicy && onSelect({
        customerPolicyID: Number(selectedPolicy.value),
        accountCode: selectedPolicy.accountCode,
        name: selectedPolicy.label,
      })}
      title="اختيار Policy الفاتورة"
      description="اختر Policy التي تريد إنشاء الفاتورة عليها"
      confirmText="متابعة لإنشاء الفاتورة"
      confirmClassName="bg-primary hover:bg-primary/90"
      disabled={isFetching || isError || !selectedPolicy}
    >
      <div className="mt-4">
        {isLoading ? (
          <p role="status" className="text-sm text-gray-500">جاري تحميل Policies...</p>
        ) : isError ? (
          <div role="alert" className="space-y-2 text-sm text-red-600">
            <p>تعذر تحميل Policies العميل</p>
            <button type="button" onClick={() => refetch()} disabled={isFetching} className="underline disabled:opacity-50">
              إعادة المحاولة
            </button>
          </div>
        ) : policies.length === 0 ? (
          <p role="status" className="text-sm text-gray-500">لا توجد Policies متاحة لإنشاء فاتورة لهذا العميل</p>
        ) : (
          <FormInput
            id="invoice-customer-policy"
            as="select"
            label="Policy"
            placeholder="اختر Policy"
            value={customerPolicyID}
            onChange={(event) => setCustomerPolicyID(event.target.value)}
          >
            <option value="">اختر Policy</option>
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
