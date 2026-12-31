import {
  masterDataT,
  masterDataLabel,
  masterDataName,
} from '../../master-data-i18n.js';
import { useTranslation as useMasterDataTranslation } from 'react-i18next';
import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CreditCard,
  FileText,
  HeartHandshake,
  MapPin,
  Percent,
  Settings,
  Users,
  Paperclip,
} from 'lucide-react';
import PageLoader from '../../../../shared/ui/page-loader';
import NormalSelect from '../../../../shared/ui/NormalSelect';
import Breadcrumb from '../../../../shared/ui/breadcrumb';
import PartyCreateShortcuts from '../../../../shared/ui/party-create-shortcuts';
import PartyLedgerButton from '../../../../shared/ui/party-ledger-button';
import { useSupplier } from '../hooks/suppliers.queries';
import {
  useNetworks,
  useOperationTypes,
  usePaymentStatuses,
} from '../hooks/suppliers.queries';
import { useUpdateSupplierFinanceInfo } from '../hooks/suppliers.mutations';
const DISCOUNT_GROUP_LABELS = {
  get generalHospitalServices() {
    return masterDataT('masterData:labels.generalHospitalServices');
  },
  get radiologyCenter() {
    return masterDataT('masterData:labels.radiologyCenter');
  },
  get chronicAndAcute() {
    return masterDataT('masterData:labels.chronicAndAcuteConditions');
  },
  get otherServices() {
    return masterDataT('masterData:labels.otherServices');
  },
};
const DISCOUNT_SERVICE_LABELS = {
  get Examination() {
    return masterDataT('masterData:labels.examination');
  },
  get Radiology() {
    return masterDataT('masterData:labels.radiology');
  },
  get Lab() {
    return masterDataT('masterData:labels.laboratory');
  },
  get 'Physician Fee'() {
    return masterDataT('masterData:labels.physicianFees');
  },
  get 'Physical Therapy'() {
    return masterDataT('masterData:labels.physicalTherapy');
  },
  get 'Dental Services'() {
    return masterDataT('masterData:labels.dentalServices');
  },
  get 'Obstetrics Services'() {
    return masterDataT('masterData:labels.obstetricsServices');
  },
  get 'Surgical Services'() {
    return masterDataT('masterData:labels.surgicalServices');
  },
  get Completion() {
    return masterDataT('masterData:labels.completion');
  },
  get MRI() {
    return masterDataT('masterData:labels.mri');
  },
  get 'CT Scan'() {
    return masterDataT('masterData:labels.ctScan');
  },
  get 'Regular X-Ray'() {
    return masterDataT('masterData:labels.regularXRay');
  },
  get 'With Contrast'() {
    return masterDataT('masterData:labels.withContrast');
  },
  get Doppler() {
    return masterDataT('masterData:labels.doppler');
  },
  get 'Dye Only'() {
    return masterDataT('masterData:labels.contrastOnly');
  },
  get 'Nuclear Scan'() {
    return masterDataT('masterData:labels.nuclearScan');
  },
  get 'Chronic-Local'() {
    return masterDataT('masterData:labels.chronicLocal');
  },
  get 'Chronic-Imported'() {
    return masterDataT('masterData:labels.chronicImported');
  },
  get 'Acute-Local'() {
    return masterDataT('masterData:labels.acuteLocal');
  },
  get 'Acute-Imported'() {
    return masterDataT('masterData:labels.acuteImported');
  },
  get 'Outpatient Services'() {
    return masterDataT('masterData:labels.outpatientServices');
  },
  get Ophthalmology() {
    return masterDataT('masterData:labels.ophthalmology');
  },
  get Unknown() {
    return masterDataT('masterData:labels.other');
  },
};
const includeCurrentOption = (options, value, label) => {
  const displayOptions = options.map((option) => ({
    ...option,
    label: masterDataLabel(masterDataName(option, 'label') || masterDataName(option) || option.value),
  }));
  const current = value != null ? String(value) : '';
  if (!current || displayOptions.some((option) => String(option.value) === current)) return displayOptions;
  return [{ value: current, label: masterDataLabel(label || current) }, ...displayOptions];
};

const statusClass = (status) => {
  const normalized = String(status || '')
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
const BooleanField = ({ label, value }) => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  return (
    <div>
      <label className="mb-1 block text-base font-medium text-gray-500">
        {label}
      </label>
      <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-base">
        {value ? (
          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            {dataT('labels.yes')}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-medium text-gray-400">
            <span className="h-2.5 w-2.5 rounded-full bg-gray-300" />
            {dataT('labels.no')}
          </span>
        )}
      </div>
    </div>
  );
};
const StatusBadge = ({ statusName }) => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  const color = statusClass(statusName);
  return (
    <div>
      <label className="mb-1 block text-base font-medium text-gray-500">
        {dataT('labels.status')}
      </label>
      <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-base">
        <span
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-medium ${color}`}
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
    key: 'locations',
    get label() {
      return masterDataT('masterData:labels.locations');
    },
    icon: MapPin,
  },
  {
    key: 'contacts',
    get label() {
      return masterDataT('masterData:labels.contacts');
    },
    icon: Users,
  },
  {
    key: 'financial',
    get label() {
      return masterDataT('masterData:labels.financialInformation');
    },
    icon: CreditCard,
  },
  {
    key: 'programs',
    get label() {
      return masterDataT('masterData:labels.allowedPrograms');
    },
    icon: FileText,
  },
  {
    key: 'attachments',
    get label() {
      return masterDataT('masterData:labels.attachments');
    },
    icon: Paperclip,
  },
  {
    key: 'discounts',
    get label() {
      return masterDataT('masterData:labels.discounts');
    },
    icon: Percent,
  },
  {
    key: 'medicardDiscounts',
    get label() {
      return masterDataT('masterData:labels.medicardDiscounts');
    },
    icon: HeartHandshake,
  },
  {
    key: 'settings',
    get label() {
      return masterDataT('masterData:labels.settings');
    },
    icon: Settings,
  },
];
const SupplierDetails = () => {
  const { t: dataT } = useMasterDataTranslation('masterData');
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: supplier, isLoading } = useSupplier(id);
  const { data: operationTypes = [] } = useOperationTypes();
  const { data: networks = [] } = useNetworks();
  const { data: paymentsStatuses = [] } = usePaymentStatuses();
  const updateFinanceInfoMutation = useUpdateSupplierFinanceInfo();
  const [activeTab, setActiveTab] = useState('basic');
  const [paymentStatusId, setPaymentStatusId] = useState('');
  const [operationType, setOperationType] = useState('');
  const [network, setNetwork] = useState('');
  const handleSaveFinanceInfo = () => {
    updateFinanceInfoMutation.mutate({
      id: Number(id),
      paymentStatusId: paymentStatusValue,
      operationType: operationTypeValue,
      network: networkValue,
    });
  };
  if (isLoading)
    return <PageLoader label={dataT('labels.loadingSupplierDetails')} />;
  if (!supplier) {
    return (
      <div className="p-6 text-center text-gray-500">
        {dataT('labels.supplierNotFound')}
      </div>
    );
  }
  const basicInfo = supplier.basicInfo || {};
  const locations = supplier.locations || [];
  const contacts = supplier.contacts || [];
  const financeInfo = supplier.financeInfo || {};
  const allowedPrograms = supplier.allowedPrograms || [];
  const attachments = supplier.attachments || [];
  const discounts = supplier.discounts || {};
  const medicardDiscounts = supplier.medicardDiscounts || {};
  const paymentStatusValue =
    paymentStatusId ||
    (financeInfo.paymentStatusId != null
      ? String(financeInfo.paymentStatusId)
      : '');
  const paymentStatusOptions = includeCurrentOption(
    paymentsStatuses.map((status) => ({
      value: String(status.paymentStatusID ?? status.id ?? status.value ?? ''),
      label: masterDataLabel(masterDataName(status) || status.label || ''),
    })),
    paymentStatusValue,
    (() => {
      const current = paymentsStatuses.find(
        (status) =>
          String(status.paymentStatusID ?? status.id ?? status.value ?? '') ===
          paymentStatusValue
      );
      return masterDataLabel(masterDataName(current)) || paymentStatusValue;
    })()
  );
  const operationTypeValue =
    operationType ||
    (financeInfo.operationType != null
      ? String(financeInfo.operationType)
      : '');
  const operationTypeOptions = includeCurrentOption(
    operationTypes,
    operationTypeValue,
    operationTypeValue
  );
  const networkValue =
    network || (financeInfo.network != null ? String(financeInfo.network) : '');
  const networkOptions = includeCurrentOption(
    networks,
    networkValue,
    networkValue
  );
  const visibleTabs = TABS;
  return (
    <div className="space-y-6 p-6">
      <Breadcrumb
        items={[
          {
            label: dataT('labels.suppliers'),
            to: '/suppliers',
          },
          {
            label:
              masterDataName(basicInfo, 'providerName') ||
              dataT('labels.supplierDetails'),
          },
        ]}
      />
      <div className="overflow-hidden rounded-2xl ">
        <div className="bg-linear-to-r from-primary to-primary/80 px-8 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-white/20 text-white">
                <span className="text-2xl font-bold">
                  {masterDataName(basicInfo, 'providerName')?.[0]}
                </span>
              </div>
              <div className="text-white">
                <h1 className="text-2xl font-bold">
                  {masterDataName(basicInfo, 'providerName')}
                </h1>
                <p className="mt-0.5 text-white/70">
                  {basicInfo.providerNameEn}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <PartyCreateShortcuts
                partyType="supplier"
                partyId={id}
                partyName={
                  masterDataName(basicInfo, 'providerName') ||
                  basicInfo.providerNameEn
                }
              />
              <PartyLedgerButton
                partyType="supplier"
                partyId={id}
                variant="header"
              />
              <button
                onClick={() => navigate('/suppliers')}
                className="flex items-center gap-2 rounded-xl bg-white/20 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/30"
              >
                {dataT('labels.backToSuppliers')}
                <ArrowLeft size={16} className="rtl:rotate-180" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex gap-1 overflow-x-auto border-b border-gray-100 px-4 pt-3">
          {visibleTabs.map((tab) => {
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
                label={dataT('labels.nameInArabic')}
                value={basicInfo.providerNameAr}
              />
              <ReadOnlyField
                label={dataT('labels.nameInEnglish')}
                value={basicInfo.providerNameEn}
              />
              <ReadOnlyField
                label={dataT('labels.supplierCode')}
                value={basicInfo.supplierCode}
              />
              <ReadOnlyField
                label={dataT('labels.supplierClass')}
                value={basicInfo.providerClass}
              />
              <ReadOnlyField
                label={dataT('labels.category')}
                value={basicInfo.categoryName}
              />
              <ReadOnlyField
                label={dataT('labels.providerType')}
                value={basicInfo.providerType ?? supplier.providerType}
              />
              <ReadOnlyField
                label={dataT('labels.generalSpecialty')}
                value={basicInfo.generalSpecialist}
              />
              <ReadOnlyField
                label={dataT('labels.subspecialty')}
                value={basicInfo.subSpecialist}
              />
              <StatusBadge statusName={basicInfo.status} />
              <ReadOnlyField
                label={dataT('labels.importanceLevel')}
                value={basicInfo.importanceLevel}
              />
              <ReadOnlyField
                label={dataT('labels.reviewStatus')}
                value={basicInfo.reviewStatus}
              />
              <ReadOnlyField
                label={dataT('labels.paymentDays')}
                value={basicInfo.batchDueDays}
              />
              <ReadOnlyField
                label={dataT('labels.hotline')}
                value={basicInfo.hotLine}
              />
              <ReadOnlyField
                label={dataT('labels.headOfficeGovernorate')}
                value={basicInfo.headQuartersGovernorate}
              />
              <ReadOnlyField
                label={dataT('labels.headOfficeAddress')}
                value={basicInfo.headQuarterAddress}
              />
              <ReadOnlyField
                label={dataT('labels.localDiscount')}
                value={
                  basicInfo.localDiscount != null
                    ? `${basicInfo.localDiscount}%`
                    : null
                }
              />
              <ReadOnlyField
                label={dataT('labels.importedDiscount')}
                value={
                  basicInfo.importedDiscount != null
                    ? `${basicInfo.importedDiscount}%`
                    : null
                }
              />
              <BooleanField
                label={dataT('labels.active')}
                value={basicInfo.isActive}
              />
              <ReadOnlyField
                label={dataT('labels.notes')}
                value={basicInfo.notes}
                className="md:col-span-2"
              />
            </div>
          )}

          {activeTab === 'locations' && (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-max min-w-full table-auto border-collapse text-sm">
                {' '}
                <thead>
                  <tr className="bg-gray-100 text-gray-700">
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      #
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.name')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.governorate')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.city')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.district')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.address')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.phone1')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.mobile1')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.mobile2')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.latitude')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.longitude')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.googleMapsLink')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.kilometers')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.status')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.deleted')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {locations.map((loc, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="border border-gray-200 px-4 py-3 text-gray-500">
                        {idx + 1}
                      </td>
                      <td className="border border-gray-200 px-4 py-3">
                        {loc.name || '-'}
                      </td>
                      <td className="border border-gray-200 px-4 py-3">
                        {loc.government || '-'}
                      </td>
                      <td className="border border-gray-200 px-4 py-3">
                        {loc.city || '-'}
                      </td>
                      <td className="border border-gray-200 px-4 py-3">
                        {loc.areaAr || '-'}
                      </td>
                      <td className="border border-gray-200 px-4 py-3">
                        {loc.addressAr || '-'}
                      </td>
                      <td
                        className="border border-gray-200 px-4 py-3"
                        dir="ltr"
                      >
                        {loc.telephone1 || '-'}
                      </td>
                      <td
                        className="border border-gray-200 px-4 py-3"
                        dir="ltr"
                      >
                        {loc.mobile1 || '-'}
                      </td>
                      <td
                        className="border border-gray-200 px-4 py-3"
                        dir="ltr"
                      >
                        {loc.mobile2 || '-'}
                      </td>
                      <td
                        className="border border-gray-200 px-4 py-3"
                        dir="ltr"
                      >
                        {loc.latitude || '-'}
                      </td>
                      <td
                        className="border border-gray-200 px-4 py-3"
                        dir="ltr"
                      >
                        {loc.longitude || '-'}
                      </td>
                      <td className="border border-gray-200 px-4 py-3">
                        {loc.googleMapsUrl || '-'}
                      </td>
                      <td
                        className="border border-gray-200 px-4 py-3"
                        dir="ltr"
                      >
                        {loc.kilo || '-'}
                      </td>
                      <td className="border border-gray-200 px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${statusClass(loc.status)}`}
                        >
                          {loc.status || '-'}
                        </span>
                      </td>
                      <td className="border border-gray-200 px-4 py-3">
                        {loc.deleted || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'contacts' && (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full border-collapse text-sm">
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
                      {dataT('labels.notes')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="border border-gray-200 px-4 py-8 text-center text-gray-400"
                      >
                        {dataT('labels.noContacts')}
                      </td>
                    </tr>
                  ) : (
                    contacts.map((contact, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="border border-gray-200 px-4 py-3 text-gray-500">
                          {idx + 1}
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
                          {contact.notes || '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'financial' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
                <ReadOnlyField
                  label={dataT('labels.commercialRegister')}
                  value={financeInfo.commercialRegistrationNumber}
                />
                <ReadOnlyField
                  label={dataT('labels.vatNumber')}
                  value={financeInfo.vatNumber}
                />
                <ReadOnlyField
                  label={dataT('labels.administrationFeeRate')}
                  value={
                    financeInfo.adminFees != null
                      ? `${financeInfo.adminFees}%`
                      : null
                  }
                />
                <ReadOnlyField
                  label={dataT('labels.taxRate')}
                  value={
                    financeInfo.taxes != null ? `${financeInfo.taxes}%` : null
                  }
                />
                <ReadOnlyField
                  label={dataT('labels.withholdingTaxDocumentDate')}
                  value={financeInfo.taxAdvanceDocumentDate}
                />
                <ReadOnlyField
                  label={dataT('labels.record')}
                  value={financeInfo.record}
                />
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                <h3 className="mb-4 text-base font-semibold text-gray-700">
                  {dataT('labels.editableDetails')}
                </h3>
                <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-3">
                  <NormalSelect
                    label={dataT('labels.paymentStatus')}
                    value={paymentStatusValue}
                    onChange={(e) => setPaymentStatusId(e.target.value)}
                    options={paymentStatusOptions}
                    disabled={updateFinanceInfoMutation.isPending}
                  />
                  <NormalSelect
                    label={dataT('labels.operationType')}
                    value={operationTypeValue}
                    onChange={(e) => setOperationType(e.target.value)}
                    options={operationTypeOptions}
                    disabled={updateFinanceInfoMutation.isPending}
                  />
                  <NormalSelect
                    label={dataT('labels.network')}
                    value={networkValue}
                    onChange={(e) => setNetwork(e.target.value)}
                    options={networkOptions}
                    disabled={updateFinanceInfoMutation.isPending}
                  />
                </div>
                <div className="mt-5 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveFinanceInfo}
                    disabled={updateFinanceInfoMutation.isPending}
                    className="rounded-lg bg-primary px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {updateFinanceInfoMutation.isPending
                      ? dataT('labels.saving')
                      : dataT('labels.saveDetails')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'programs' && (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-100 text-gray-700">
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      #
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.programName')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.program')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {allowedPrograms.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="border border-gray-200 px-4 py-8 text-center text-gray-400"
                      >
                        {dataT('labels.noAllowedPrograms')}
                      </td>
                    </tr>
                  ) : (
                    allowedPrograms.map((prog, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="border border-gray-200 px-4 py-3 text-gray-500">
                          {idx + 1}
                        </td>
                        <td className="border border-gray-200 px-4 py-3">
                          {prog.name || '-'}
                        </td>
                        <td className="border border-gray-200 px-4 py-3">
                          {prog.program || '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'attachments' && (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-100 text-gray-700">
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      #
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.fileName')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.fileSize')}
                    </th>
                    <th className="border border-gray-200 px-4 py-3 text-start font-semibold">
                      {dataT('labels.uploadDate')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {attachments.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="border border-gray-200 px-4 py-8 text-center text-gray-400"
                      >
                        {dataT('labels.noAttachments')}
                      </td>
                    </tr>
                  ) : (
                    attachments.map((file, idx) => (
                      <tr key={idx} className="hover:bg-gray-50">
                        <td className="border border-gray-200 px-4 py-3 text-gray-500">
                          {idx + 1}
                        </td>
                        <td className="border border-gray-200 px-4 py-3">
                          {file.fileName || '-'}
                        </td>
                        <td className="border border-gray-200 px-4 py-3">
                          {file.fileSize != null ? `${file.fileSize} KB` : '-'}
                        </td>
                        <td className="border border-gray-200 px-4 py-3">
                          {file.uploadDate || '-'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'discounts' && (
            <div className="space-y-6">
              {Object.keys(discounts).length === 0 ? (
                <div className="py-8 text-center text-gray-500">
                  {dataT('labels.noDiscounts')}
                </div>
              ) : (
                Object.entries(discounts).map(([groupKey, services]) => (
                  <div
                    key={groupKey}
                    className="overflow-hidden rounded-lg border border-gray-200"
                  >
                    <div className="border-b border-gray-200 bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-700">
                      {DISCOUNT_GROUP_LABELS[groupKey] || groupKey}
                    </div>
                    <div className="grid grid-cols-1 gap-x-6 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                      {Object.entries(services).map(([service, value]) => (
                        <ReadOnlyField
                          key={service}
                          label={DISCOUNT_SERVICE_LABELS[service] || service}
                          value={value != null ? `${value}%` : null}
                        />
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'medicardDiscounts' && (
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              {Object.keys(medicardDiscounts).length === 0 ? (
                <div className="py-8 text-center text-gray-500 sm:col-span-2 lg:col-span-3">
                  {dataT('labels.noMedicardDiscounts')}
                </div>
              ) : (
                Object.entries(medicardDiscounts).map(([service, value]) => (
                  <ReadOnlyField
                    key={service}
                    label={service}
                    value={value != null ? `${value}%` : null}
                  />
                ))
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 md:grid-cols-2">
              <BooleanField
                label={dataT('labels.allowChronicConditionsOnPortal')}
                value={basicInfo.allowChronicOnPortal}
              />
              <BooleanField
                label={dataT('labels.worksWithMedicard')}
                value={basicInfo.providerWorkWithMedicard}
              />
              <BooleanField
                label={dataT('labels.medicardContractAvailable')}
                value={basicInfo.medicardContractAvailable}
              />
              <BooleanField
                label={dataT('labels.medicardProvider')}
                value={basicInfo.medicardProvider}
              />
              {basicInfo.providerLogo && (
                <ReadOnlyField
                  label={dataT('labels.supplierLogo')}
                  value={basicInfo.providerLogo}
                  className="md:col-span-2"
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default SupplierDetails;
