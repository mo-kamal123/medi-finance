import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import CashVoucherForm from '../components/cash-voucher-form';
import { useCashVoucher } from '../hooks/cash-vouchers.queries';
const normalizeItem = (value) => value?.data ?? value;
const CashVoucherDetails = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const { id } = useParams();
  const { data } = useCashVoucher(id);
  const voucher = normalizeItem(data) || {};
  return (
    <div className="space-y-4 p-6">
      <Breadcrumb
        items={[
          {
            label: transactionT('labels.receiptAndPaymentVouchers'),
            to: '/cash-vouchers',
          },
          {
            label: transactionT('labels.voucher', {
              value1: voucher.voucherNumber || id,
            }),
          },
        ]}
      />
      <CashVoucherForm defaultValues={voucher} mode="edit" />
    </div>
  );
};
export default CashVoucherDetails;
