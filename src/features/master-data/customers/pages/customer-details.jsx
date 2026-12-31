import {
  masterDataT,
  masterDataLabel,
  masterDataName,
} from '../../master-data-i18n.js';
import { useTranslation as useMasterDataTranslation } from 'react-i18next';
import { useState } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Users,
  GitBranch,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import PageLoader from '../../../../shared/ui/page-loader';
import Pagination from '../../../../shared/ui/pagination';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import PartyCreateShortcuts from '../../../../shared/ui/party-create-shortcuts';
import PartyLedgerButton from '../../../../shared/ui/party-ledger-button';
import Table from '../../../../shared/ui/table';
import { formatDate } from '../../../../shared/utils/formatters';
import { useCustomer } from '../hooks/customers.queries';
import CustomerConsumptionPanel from '../components/customer-consumption-panel';
import { canViewRoute } from '../../../auth/route-permissions';
const ReadOnlyField = ({ label, value, className = '' }) => {
  useMasterDataTranslation('masterData');
  return (
    <div className={className}>
      <label className="mb-1 block text-base font-medium text-gray-500">
        {label}
      </label>
      <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-base text-gray-900">
        {value || <span className="text-gray-400">-</span>}
      </div>
    </div>
  );
};
const statusClass = (statusName) => {
  const normalized = String(statusName || '')
    .trim()
    .toLowerCase();
  if (normalized.startsWith('deactiv') || normalized.includes('inactiv')) {
    return 'bg-red-100 text-red-700 border-red-200';
  }
  if (normalized.startsWith('activ') || normalized === 'active') {
    return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  }
  if (normalized === 'hold') {
    return 'bg-amber-100 text-amber-700 border-amber-200';
  }
  return 'bg-gray-100 text-gray-700 border-gray-200';
};
const StatusBadge = ({ statusName }) => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  return (
    <div>
      <label className="mb-1 block text-base font-medium text-gray-500">
        {dataT('labels.status')}
      </label>
      <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-base">
        <span
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-medium ${statusClass(statusName)}`}
        >
          {masterDataLabel(statusName || '-')}
        </span>
      </div>
    </div>
  );
};
const TABS = [
  {
    key: 'basic',
    get label() {
      return masterDataT('masterData:labels.basicInformation');
    },
    icon: Building2,
  },
  {
    key: 'contacts',
    get label() {
      return masterDataT('masterData:labels.contacts');
    },
    icon: Users,
  },
  {
    key: 'branches',
    get label() {
      return masterDataT('masterData:labels.branches');
    },
    icon: GitBranch,
  },
  {
    key: 'policies',
    get label() {
      return masterDataT('masterData:labels.policies');
    },
    icon: FileText,
  },
  {
    key: 'consumption',
    get label() {
      return masterDataT('masterData:labels.consumption');
    },
    icon: FileSpreadsheet,
  },
];
const POLICY_COLUMNS = [
  {
    get header() {
      return masterDataT('masterData:labels.policyNumber');
    },
    key: 'policyId',
  },
  {
    get header() {
      return masterDataT('masterData:labels.startDate');
    },
    key: 'startDate',
    type: 'custom',
    render: (policy) => formatDate(policy.startDate),
  },
  {
    get header() {
      return masterDataT('masterData:labels.endDate');
    },
    key: 'endDate',
    type: 'custom',
    render: (policy) => formatDate(policy.endDate),
  },
  {
    get header() {
      return masterDataT('masterData:labels.withWataniya');
    },
    key: 'isWithWataniya',
    type: 'custom',
    render: (policy) =>
      policy.isWithWataniya == null
        ? '-'
        : policy.isWithWataniya
          ? masterDataT('masterData:labels.yes')
          : masterDataT('masterData:labels.no'),
  },
  {
    get header() {
      return masterDataT('masterData:labels.insured');
    },
    key: 'isInsured',
    type: 'custom',
    render: (policy) =>
      policy.isInsured == null
        ? '-'
        : policy.isInsured
          ? masterDataT('masterData:labels.yes')
          : masterDataT('masterData:labels.no'),
  },
  {
    get header() {
      return masterDataT('masterData:labels.insuranceCompany');
    },
    key: 'insuranceCompanyName',
  },
];
const CustomerDetails = () => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  const permissions = useOutletContext();
  const canViewConsumption = canViewRoute(permissions, '/consumption-report');
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: customer, isLoading } = useCustomer(id);
  const [activeTab, setActiveTab] = useState('basic');
  const [contactsPage, setContactsPage] = useState(1);
  const [branchesPage, setBranchesPage] = useState(1);
  const [contactsPageSize, setContactsPageSize] = useState(5);
  const [branchesPageSize, setBranchesPageSize] = useState(5);
  if (isLoading)
    return <PageLoader label={dataT('labels.loadingCustomerDetails')} />;
  if (!customer) {
    return (
      <div className="p-6 text-center text-gray-500">
        {dataT('labels.customerNotFound')}
      </div>
    );
  }
  const contacts = customer.contacts || [];
  const branches = customer.branches || [];
  const policies = Array.isArray(customer.policies) ? customer.policies : [];
  const contactsTotalPages = Math.max(
    Math.ceil(contacts.length / contactsPageSize),
    1
  );
  const branchesTotalPages = Math.max(
    Math.ceil(branches.length / branchesPageSize),
    1
  );
  const visibleContacts = contacts.slice(
    (contactsPage - 1) * contactsPageSize,
    contactsPage * contactsPageSize
  );
  const visibleBranches = branches.slice(
    (branchesPage - 1) * branchesPageSize,
    branchesPage * branchesPageSize
  );
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: dataT('labels.customers'),
            to: '/customers',
          },
          {
            label:
              masterDataName(customer, 'clientName') ||
              dataT('labels.customerDetails'),
          },
        ]}
      />
      <div className="overflow-hidden rounded-2xl">
        <div className="bg-linear-to-r from-primary to-primary/80 px-8 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner">
                <span className="text-2xl font-bold">
                  {masterDataName(customer, 'clientName')?.[0]}
                </span>
              </div>
              <div className="text-white">
                <h1 className="text-2xl font-bold">
                  {masterDataName(customer, 'clientName')}
                </h1>
                <p className="mt-0.5 text-white/70">
                  {customer.accountCode ||
                    dataT('labels.customerCode', {
                      value1: customer.customerID,
                    })}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PartyCreateShortcuts
                partyType="customer"
                partyId={customer.customerID ?? id}
                partyName={masterDataName(customer, 'clientName')}
                accountCode={customer.accountCode}
              />
              <button
                onClick={() => navigate('/customers')}
                className="flex items-center gap-2 rounded-xl bg-white/20 px-4 py-2 text-base font-medium text-white transition-colors hover:bg-white/30"
              >
                {dataT('labels.backToCustomers')}
                <ArrowLeft size={16} className="rtl:rotate-180" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex gap-1 overflow-x-auto border-b border-gray-100 px-4 pt-3">
          {TABS.filter(
            (tab) => tab.key !== 'consumption' || canViewConsumption
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-t-lg px-4 py-2.5 text-base font-medium transition-colors ${isActive ? 'border-b-2 border-primary bg-primary/5 text-primary' : 'text-gray-500 hover:text-gray-700'}`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {activeTab === 'basic' && (
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
              <ReadOnlyField
                label={dataT('labels.customerCode74')}
                value={customer.customerID}
              />
              <ReadOnlyField
                label={dataT('labels.customerName')}
                value={masterDataName(customer, 'clientName')}
              />
              <ReadOnlyField
                label={dataT('labels.accountCode')}
                value={customer.accountCode}
              />
              <ReadOnlyField
                label={dataT('labels.accountName')}
                value={masterDataName(customer, 'accountName')}
              />
              <ReadOnlyField
                label={dataT('labels.reimbursementDays')}
                value={customer.reimbursementDueDays}
              />
              <ReadOnlyField
                label={dataT('labels.customerCategory')}
                value={customer.clientCategory}
              />
              <ReadOnlyField
                label={dataT('labels.customerType')}
                value={customer.clientType}
              />
              <StatusBadge statusName={customer.status} />
            </div>
          )}

          {activeTab === 'contacts' && (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-lg">
                <table className="w-full border-collapse text-base">
                  <thead>
                    <tr className="bg-gray-100 text-gray-700">
                      <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                        #
                      </th>
                      <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                        {dataT('labels.name')}
                      </th>
                      <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                        {dataT('labels.jobTitle')}
                      </th>
                      <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                        {dataT('labels.email')}
                      </th>
                      <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                        {dataT('labels.mobile')}
                      </th>
                      <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                        {dataT('labels.address')}
                      </th>
                      <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                        {dataT('labels.notes')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {contacts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="border border-gray-200 px-4 py-8 text-center text-gray-400"
                        >
                          {dataT('labels.noContacts')}
                        </td>
                      </tr>
                    ) : (
                      visibleContacts.map((contact, idx) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="border border-gray-200 px-4 py-3 text-gray-500">
                            {(contactsPage - 1) * contactsPageSize + idx + 1}
                          </td>
                          <td className="border border-gray-200 px-4 py-3">
                            {contact.name || '-'}
                          </td>
                          <td className="border border-gray-200 px-4 py-3">
                            {contact.jobTitle || '-'}
                          </td>
                          <td
                            className="border border-gray-200 px-4 py-3"
                            dir="ltr"
                          >
                            {contact.email || '-'}
                          </td>
                          <td
                            className="border border-gray-200 px-4 py-3"
                            dir="ltr"
                          >
                            {contact.mobile || '-'}
                          </td>
                          <td className="border border-gray-200 px-4 py-3">
                            {contact.address || '-'}
                          </td>
                          <td className="border border-gray-200 px-4 py-3">
                            {contact.notes || '-'}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={contactsPage}
                totalPages={contactsTotalPages}
                pageSize={contactsPageSize}
                onPageChange={setContactsPage}
                onPageSizeChange={(size) => {
                  setContactsPageSize(size);
                  setContactsPage(1);
                }}
              />
            </div>
          )}

          {activeTab === 'branches' && (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-lg">
                <table className="w-full border-collapse text-base">
                  <thead>
                    <tr className="bg-gray-100 text-gray-700">
                      <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                        #
                      </th>
                      <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                        {dataT('labels.branchName')}
                      </th>
                      <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                        {dataT('labels.status')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {branches.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="border border-gray-200 px-4 py-8 text-center text-gray-400"
                        >
                          {dataT('labels.noBranches')}
                        </td>
                      </tr>
                    ) : (
                      visibleBranches.map((branch, idx) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="border border-gray-200 px-4 py-3 text-gray-500">
                            {(branchesPage - 1) * branchesPageSize + idx + 1}
                          </td>
                          <td className="border border-gray-200 px-4 py-3">
                            {branch.branchName || '-'}
                          </td>
                          <td className="border border-gray-200 px-4 py-3">
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-sm font-medium ${statusClass(branch.branchStatus)}`}
                            >
                              {branch.branchStatus || '-'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={branchesPage}
                totalPages={branchesTotalPages}
                pageSize={branchesPageSize}
                onPageChange={setBranchesPage}
                onPageSizeChange={(size) => {
                  setBranchesPageSize(size);
                  setBranchesPage(1);
                }}
              />
            </div>
          )}

          {activeTab === 'policies' && (
            <Table
              columns={[
                ...POLICY_COLUMNS,
                {
                  header: dataT('labels.accountStatement'),
                  key: 'ledger',
                  type: 'custom',
                  render: (policy) => (
                    <PartyLedgerButton
                      partyType="customer"
                      partyId={customer.customerID ?? id}
                      customerPolicyId={policy.customerPolicyID}
                    />
                  ),
                },
              ]}
              data={policies}
              emptyMessage={dataT('labels.thisCustomerHasNoPolicies')}
            />
          )}

          {activeTab === 'consumption' && canViewConsumption && (
            <CustomerConsumptionPanel
              key={id}
              customerId={customer.customerID ?? id}
              isWithWataniya={false}
            />
          )}
        </div>
      </div>
    </div>
  );
};
export default CustomerDetails;
