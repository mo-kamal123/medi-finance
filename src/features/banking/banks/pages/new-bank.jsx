import { useTranslation as useBankingTranslation } from 'react-i18next';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import BankForm from '../components/bank-form';
const NewBank = () => {
  const { t: bankT } = useBankingTranslation('banking');
  return (
    <div className="space-y-4 p-6">
      <Breadcrumb
        items={[
          {
            label: bankT('labels.banks'),
            to: '/banks',
          },
          {
            label: bankT('labels.addBank'),
          },
        ]}
      />
      <header className="rounded-2xl border border-main bg-main p-6 text-white">
        <h1 className="text-2xl font-bold">{bankT('labels.addBank')}</h1>
        <p className="mt-1 text-sm text-white/70">
          {bankT('labels.enterNewBankDetails')}
        </p>
      </header>
      <BankForm />
    </div>
  );
};
export default NewBank;
