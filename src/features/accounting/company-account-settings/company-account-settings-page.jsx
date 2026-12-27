import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOutletContext } from 'react-router-dom';
import {
  Archive,
  Info,
  Landmark,
  Layers,
  Save,
  Search,
  Settings,
  SlidersHorizontal,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuthProfile } from '../../auth/auth-profile-context';
import { isSuperAdmin } from '../../auth/authorization';
import Breadcrumb from '../../../shared/ui/breadcrumb';
import PageLoader from '../../../shared/ui/page-loader';
import { toast } from '../../../shared/lib/toast';
import {
  getCompanyAccountSettings,
  saveCompanyAccountSettings,
} from './company-account-settings.api';
import {
  accountTypeLabel,
  buildSettingsChanges,
  groupSettings,
  matchesSetting,
  settingsErrorMessage,
} from './company-account-settings.utils';
import SettingAccountPicker from './setting-account-picker';

const queryKey = ['company-account-settings', 'list'];
const groupStyles = {
  cash: {
    Icon: Wallet,
    tone: 'bg-emerald-50 text-emerald-700',
    border: 'border-emerald-200',
    description: 'الحسابات المستخدمة تلقائيًا في عمليات الصندوق.',
  },
  customers: {
    Icon: Users,
    tone: 'bg-sky-50 text-sky-700',
    border: 'border-sky-200',
    description: 'حسابات العملاء والذمم المدينة.',
  },
  suppliers: {
    Icon: Truck,
    tone: 'bg-amber-50 text-amber-700',
    border: 'border-amber-200',
    description: 'حسابات الموردين والذمم الدائنة.',
  },
  banks: {
    Icon: Landmark,
    tone: 'bg-indigo-50 text-indigo-700',
    border: 'border-indigo-200',
    description: 'الحسابات المرتبطة بالبنوك وحركة الشيكات.',
  },
  closing: {
    Icon: Archive,
    tone: 'bg-violet-50 text-violet-700',
    border: 'border-violet-200',
    description: 'حسابات الأرصدة الافتتاحية والإقفالات المالية.',
  },
  batches: {
    Icon: Layers,
    tone: 'bg-teal-50 text-teal-700',
    border: 'border-teal-200',
    description: 'الحسابات المستخدمة في عمليات الباتشات.',
  },
  other: {
    Icon: SlidersHorizontal,
    tone: 'bg-gray-100 text-gray-700',
    border: 'border-gray-200',
    description: 'إعدادات محاسبية إضافية خاصة بالشركة.',
  },
};
const formatUpdatedAt = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('ar-EG', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date);
};

const CompanyAccountSettingsPage = () => {
  const profile = useAuthProfile();
  const permissions = useOutletContext() ?? profile?.permissions;
  const admin = isSuperAdmin(profile);
  const canView = admin || permissions?.Accounts?.View === true;
  const canEdit = canView && (admin || permissions?.Accounts?.Edit === true);
  const client = useQueryClient();
  const saving = useRef(false);
  const validatingAccounts = useRef(new Set());
  const [validationCount, setValidationCount] = useState(0);
  const [changes, setChanges] = useState({});
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('');
  const settings = useQuery({
    queryKey,
    queryFn: ({ signal }) => getCompanyAccountSettings(signal),
    enabled: canView,
    refetchOnWindowFocus: false,
  });
  const mutation = useMutation({
    mutationFn: saveCompanyAccountSettings,
    retry: false,
    onSuccess: async () => {
      setChanges({});
      toast.success('تم حفظ الإعدادات بنجاح');
      await client.invalidateQueries({ queryKey });
    },
  });

  if (!canView)
    return (
      <div role="alert" className="rounded-xl bg-amber-50 p-6 text-amber-800">
        ليس لديك صلاحية لعرض هذه الصفحة.
      </div>
    );
  if (settings.isPending)
    return (
      <div role="status" aria-busy="true">
        <PageLoader label="جاري تحميل الإعدادات المحاسبية..." />
      </div>
    );
  if (settings.isError)
    return (
      <div role="alert" className="rounded-xl bg-red-50 p-6 text-red-700">
        {settingsErrorMessage(settings.error, 'تعذر تحميل الإعدادات المحاسبية')}{' '}
        <button
          type="button"
          className="mx-3 underline"
          onClick={() => void settings.refetch()}
        >
          إعادة المحاولة
        </button>
      </div>
    );

  const items = settings.data.settings;
  const pending = buildSettingsChanges(items, changes);
  const busy = mutation.isPending || settings.isFetching;
  const groups = groupSettings(
    items.filter((setting) =>
      matchesSetting(setting, search, changes[setting.purpose])
    )
  );
  const activeGroup =
    groups.find((group) => group.key === activeTab) ?? groups[0];
  const switchTabWithKeyboard = (event, index) => {
    let next;
    if (event.key === 'ArrowLeft') next = (index + 1) % groups.length;
    else if (event.key === 'ArrowRight')
      next = (index - 1 + groups.length) % groups.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = groups.length - 1;
    else return;
    event.preventDefault();
    setActiveTab(groups[next].key);
    document.getElementById(`settings-tab-${groups[next].key}`)?.focus();
  };
  const save = async () => {
    if (
      !canEdit ||
      busy ||
      saving.current ||
      validatingAccounts.current.size ||
      !pending.length
    )
      return;
    saving.current = true;
    try {
      await mutation.mutateAsync(pending);
    } catch {
      // The server's message is displayed below; keep all unsaved selections.
    } finally {
      saving.current = false;
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <Breadcrumb
        items={[{ label: 'الإعدادات' }, { label: 'الإعدادات المحاسبية' }]}
      />
      <header className="overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-l from-primary to-[#173f43] p-5 text-white sm:p-7">
        <div className="flex items-start gap-3">
          <span className="rounded-xl border border-white/20 bg-white/10 p-3 text-white">
            <Settings size={23} aria-hidden="true" />
          </span>
          <div>
            <p className="mb-1 text-xs font-medium text-white/70">
              إعدادات الشركة · الحسابات التلقائية
            </p>
            <h1 className="text-xl font-bold text-white sm:text-2xl">
              الإعدادات المحاسبية للشركة
            </h1>
            <p className="mt-2 text-sm leading-7 text-white/80">
              الحسابات المستخدمة تلقائيًا في القيود الخاصة بالشركة الحالية.
            </p>
          </div>
        </div>
        <p className="mt-5 flex items-start gap-2 rounded-xl border border-white/10 bg-white/10 p-3 text-sm leading-7 text-white/90">
          <Info
            size={18}
            className="mt-1 shrink-0 text-white/80"
            aria-hidden="true"
          />
          تغيير الإعداد يؤثر على العمليات الجديدة فقط، ولا يغيّر القيود القديمة.
        </p>
        {!canEdit && (
          <p className="mt-3 text-sm text-white/75">
            صلاحيات حسابك تسمح بعرض الإعدادات فقط.
          </p>
        )}
      </header>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <label className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 sm:max-w-md">
          <Search
            size={18}
            className="shrink-0 text-gray-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="البحث داخل الإعدادات"
            placeholder="ابحث باسم الإعداد أو اسم الحساب أو الكود"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="min-w-0 flex-1 bg-transparent py-3 text-sm text-gray-900 outline-none"
          />
        </label>
        <span className="text-sm text-gray-500">
          {items.length} إعداد · {pending.length} تعديل غير محفوظ
        </span>
      </div>

      {groups.length > 0 && (
        <div
          role="tablist"
          aria-label="مجموعات الإعدادات المحاسبية"
          className="flex gap-2 overflow-x-auto rounded-2xl border border-gray-200 bg-white p-2"
        >
          {groups.map((group, index) => {
            const style = groupStyles[group.key];
            const TabIcon = style.Icon;
            const active = group.key === activeGroup.key;
            const dirty = group.settings.some((setting) =>
              pending.some((change) => change.purpose === setting.purpose)
            );
            return (
              <button
                key={group.key}
                type="button"
                role="tab"
                id={`settings-tab-${group.key}`}
                aria-controls={`settings-panel-${group.key}`}
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => setActiveTab(group.key)}
                onKeyDown={(event) => switchTabWithKeyboard(event, index)}
                className={`flex min-h-12 shrink-0 items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${active ? `${style.tone} ${style.border}` : 'border-transparent text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}
              >
                <TabIcon size={18} aria-hidden="true" />
                {group.title}
                <span
                  className={`rounded-md px-1.5 py-0.5 text-xs ${active ? 'bg-white/60 dark:bg-black/20' : 'bg-gray-100 text-gray-500'}`}
                >
                  {group.settings.length}
                </span>
                {dirty && (
                  <span
                    className="size-2 rounded-full bg-amber-500"
                    role="img"
                    aria-label="تعديلات غير محفوظة"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {!items.length ? (
        <p className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500">
          لا توجد إعدادات محاسبية للشركة الحالية.
        </p>
      ) : !groups.length ? (
        <p className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-gray-500">
          لا توجد إعدادات مطابقة للبحث.
        </p>
      ) : (
        groups.map((group) => {
          const style = groupStyles[group.key];
          const GroupIcon = style.Icon;
          return (
            <section
              key={group.key}
              role="tabpanel"
              hidden={group.key !== activeGroup.key}
              id={`settings-panel-${group.key}`}
              tabIndex={0}
              className="space-y-4 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              aria-labelledby={`settings-tab-${group.key}`}
            >
              <header
                className={`flex items-center gap-4 rounded-2xl border p-5 ${style.tone} ${style.border}`}
              >
                <span className="rounded-xl border border-current/10 bg-white/50 p-3 dark:bg-black/10">
                  <GroupIcon size={25} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-bold">{group.title}</h2>
                  <p className="mt-1 text-sm text-gray-600">
                    {style.description}
                  </p>
                </div>
                <span className="ms-auto shrink-0 rounded-full border border-current/10 px-3 py-1 text-xs font-semibold">
                  {group.settings.length} إعداد
                </span>
              </header>
              <div className="grid gap-4 xl:grid-cols-2">
                {group.settings.map((setting) => {
                  const selected = changes[setting.purpose];
                  const modified = pending.some(
                    (item) => item.purpose === setting.purpose
                  );
                  return (
                    <article
                      key={setting.purpose}
                      className={`min-w-0 overflow-hidden rounded-2xl border bg-white ${modified ? 'border-primary/50' : 'border-gray-200'}`}
                    >
                      <div
                        className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4 ${style.tone} ${style.border}`}
                      >
                        <h3 className="font-semibold text-gray-900">
                          {setting.nameAr || setting.purpose}
                        </h3>
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-medium ${setting.isCustomized ? 'border-sky-200 bg-sky-50 text-sky-700' : 'border-gray-200 bg-white text-gray-600'}`}
                        >
                          {setting.isCustomized ? 'مخصص' : 'افتراضي'}
                        </span>
                      </div>
                      <dl className="space-y-3 px-5 py-4 text-sm">
                        <div>
                          <dt className="text-xs text-gray-500">
                            الحساب الحالي
                          </dt>
                          <dd className="mt-1 break-words font-medium text-gray-900">
                            {setting.accountId == null ? (
                              'لم يتم تحديد حساب'
                            ) : (
                              <>
                                <bdi>{setting.accountCode}</bdi>
                                {setting.accountName &&
                                  ` — ${setting.accountName}`}
                              </>
                            )}
                          </dd>
                        </div>
                        {setting.defaultCode && (
                          <div className="flex flex-wrap gap-2 text-gray-500">
                            <dt>الكود الافتراضي:</dt>
                            <dd>
                              <bdi>{setting.defaultCode}</bdi>
                            </dd>
                          </div>
                        )}
                        {(setting.updatedAt || setting.updatedBy != null) && (
                          <div className="flex flex-wrap gap-x-2 text-xs text-gray-500">
                            <dt>آخر تحديث:</dt>
                            <dd>
                              {setting.updatedAt &&
                                formatUpdatedAt(setting.updatedAt)}
                              {setting.updatedBy != null &&
                                ` · بواسطة ${setting.updatedBy}`}
                            </dd>
                          </div>
                        )}
                      </dl>
                      <div className="space-y-2 border-t border-gray-100 px-5 py-4">
                        <p className="text-xs font-semibold text-gray-700">
                          {setting.isEditable
                            ? 'تعيين الحساب'
                            : 'حساب للعرض فقط'}
                        </p>
                        {setting.accountType && (
                          <p className="text-xs text-gray-500">
                            نوع الحساب المناسب:{' '}
                            {accountTypeLabel(setting.accountType)}
                          </p>
                        )}
                        <SettingAccountPicker
                          setting={setting}
                          selected={selected}
                          disabled={
                            !canEdit || setting.isEditable !== true || busy
                          }
                          onValidationChange={(validating) => {
                            if (validating)
                              validatingAccounts.current.add(setting.purpose);
                            else
                              validatingAccounts.current.delete(
                                setting.purpose
                              );
                            setValidationCount(validatingAccounts.current.size);
                          }}
                          onChange={(account) => {
                            mutation.reset();
                            setChanges((previous) => ({
                              ...previous,
                              [setting.purpose]: account,
                            }));
                          }}
                        />
                        {setting.isEditable !== true ? (
                          <p className="text-xs text-gray-500">
                            هذا الإعداد للعرض فقط حاليًا
                          </p>
                        ) : (
                          <p className="text-xs text-gray-500">
                            {setting.allowParent
                              ? 'يمكن اختيار حساب أب أو حساب نهائي غير مقفل.'
                              : 'يجب اختيار حساب نهائي ليس له أبناء وغير مقفل.'}
                          </p>
                        )}
                        {modified && (
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-primary">
                              تعديل غير محفوظ
                            </span>
                            <button
                              type="button"
                              disabled={busy}
                              className="text-gray-500 underline disabled:opacity-50"
                              onClick={() => {
                                mutation.reset();
                                setChanges((previous) => {
                                  const next = { ...previous };
                                  delete next[setting.purpose];
                                  return next;
                                });
                              }}
                            >
                              تراجع عن التعديل
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      {canEdit && items.some((setting) => setting.isEditable === true) && (
        <div className="sticky bottom-0 space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-lg">
          {mutation.isError && (
            <p
              role="alert"
              className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
            >
              {settingsErrorMessage(mutation.error, 'تعذر حفظ الإعدادات')}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-gray-500">
              سيتم حفظ الإعدادات المعدّلة فقط ({pending.length}).
            </p>
            <button
              type="button"
              disabled={busy || validationCount > 0 || !pending.length}
              aria-busy={mutation.isPending}
              onClick={() => void save()}
              className="flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save size={17} aria-hidden="true" />
              {mutation.isPending ? 'جاري الحفظ...' : 'حفظ التعديلات'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanyAccountSettingsPage;
