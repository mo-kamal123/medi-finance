import { useTranslation as useTransactionTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import CashTransactionForm from '../components/cash-transaction-form';
import { useCashTransaction } from '../hooks/cash-transactions.queries';
const EditCashTransactionPage = () => {
  const { t: transactionT } = useTransactionTranslation('transactions');
  const { id } = useParams();
  const { data, isLoading } = useCashTransaction(id);
  if (isLoading) {
    return <div>{transactionT('labels.loadingData')}</div>;
  }
  if (!data) {
    return <div>{transactionT('labels.noDataAvailable')}</div>;
  }
  return <CashTransactionForm defaultValues={data} mode="edit" />;
};
export default EditCashTransactionPage;
