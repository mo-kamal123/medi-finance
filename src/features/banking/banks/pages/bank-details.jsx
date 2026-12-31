import { bankingT, bankingName } from '../../banking-i18n.js';
import { useTranslation as useBankingTranslation } from 'react-i18next';
import { useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  Building2,
  BookOpen,
  ListChecks,
  Receipt,
  Wallet,
  Banknote,
} from 'lucide-react';
import PageLoader from '../../../../shared/ui/page-loader';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import BankAccountsPanel from '../components/bank-accounts-panel';
import BankChequesPanel from '../components/bank-cheques-panel';
import BankForm from '../components/bank-form';
import BankTransactionsPanel from '../components/bank-transactions-panel';
import BankTransferPanel from '../components/bank-transfer-panel';
import BankReconciliationsPanel from '../../reconciliations/components/bank-reconciliations-panel';
import { useBank } from '../hooks/banks.queries';
const TABS = [
  {
    key: 'info',
    get label() {
      return bankingT('banking:labels.bankInformation');
    },
    icon: Building2,
  },
  {
    key: 'accounts',
    get label() {
      return bankingT('banking:labels.bankAccounts');
    },
    icon: Wallet,
  },
  {
    key: 'cheques',
    get label() {
      return bankingT('banking:labels.cheques');
    },
    icon: Banknote,
  },
  {
    key: 'transactions',
    get label() {
      return bankingT('banking:labels.bankTransactions');
    },
    icon: Receipt,
  },
  {
    key: 'transfers',
    get label() {
      return bankingT('banking:labels.transfers194');
    },
    icon: ListChecks,
  },
];
const BankDetails = () => {
  const { t: bankT } = useBankingTranslation('banking');
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { data, isLoading } = useBank(id);
  const activeTab = useMemo(() => {
    const pathSegment =
      location.pathname
        .replace(`/banks/${id}`, '')
        .split('/')
        .filter(Boolean)[0] || 'info';
    return TABS.some((tab) => tab.key === pathSegment) ? pathSegment : 'info';
  }, [location.pathname, id]);
  const handleTabClick = (key) => {
    navigate(key === 'info' ? `/banks/${id}` : `/banks/${id}/${key}`);
  };
  if (isLoading) {
    return <PageLoader label={bankT('labels.loadingBankDetails')} />;
  }
  if (!data) {
    return <div>{bankT('labels.noDataAvailable')}</div>;
  }
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: bankT('labels.banks'),
            to: '/banks',
          },
          {
            label: bankingName(data, 'bankName') || bankT('labels.bankDetails'),
          },
        ]}
      />

      <div className="overflow-hidden rounded-2xl">
        <div className="bg-linear-to-r from-primary to-primary/80 px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner">
                <span className="text-2xl font-bold">
                  {bankingName(data, 'bankName')?.[0]}
                </span>
              </div>
              <div className="text-white">
                <h1 className="text-2xl font-bold">
                  {bankingName(data, 'bankName')}
                </h1>
                <p className="mt-0.5 text-white/70">{data.bankNameEn}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {data.bankID && (
                <button
                  onClick={() =>
                    navigate('/bank-statement?bankId=' + data.bankID)
                  }
                  className="flex items-center gap-2 rounded-xl bg-white/20 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/30"
                >
                  <BookOpen size={16} />
                  {bankT('labels.accountStatement')}
                </button>
              )}
              <button
                onClick={() => navigate('/cheques/new?bankId=' + data.bankID)}
                className="flex items-center gap-2 rounded-xl bg-white/20 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/30"
              >
                {bankT('labels.addCheque')}
                <Banknote size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex gap-1 overflow-x-auto border-b border-gray-200 px-4 pt-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => handleTabClick(tab.key)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-t-lg px-4 py-2.5 text-base font-medium transition-colors ${isActive ? 'border-b-2 border-primary bg-primary/5 text-primary' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {activeTab === 'info' && (
            <BankForm defaultValues={data} mode="edit" />
          )}
          {activeTab === 'accounts' && <BankAccountsPanel bankId={id} />}
          {activeTab === 'cheques' && <BankChequesPanel bankId={id} />}
          {activeTab === 'transactions' && (
            <BankTransactionsPanel bankId={id} />
          )}
          {activeTab === 'transfers' && <BankTransferPanel bankId={id} />}
          {activeTab === 'reconciliation' && (
            <BankReconciliationsPanel bankId={id} />
          )}
        </div>
      </div>
    </div>
  );
};
export default BankDetails;
