import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import CashVoucherForm from '../components/cash-voucher-form';
const NewCashVoucher = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const location = useLocation();
  const initialPaymentMode = location.state?.fromCashTransactions
    ? '2'
    : undefined;
  return (
    <div className="space-y-4 p-6">
      <Breadcrumb
        items={[
          {
            label: transactionT('labels.receiptAndPaymentVouchers'),
            to: '/cash-vouchers',
          },
          {
            label: transactionT('labels.addVoucher'),
          },
        ]}
      />
      <CashVoucherForm initialPaymentMode={initialPaymentMode} />
    </div>
  );
};
export default NewCashVoucher;
