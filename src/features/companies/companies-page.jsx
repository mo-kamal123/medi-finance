import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, RefreshCw, X } from 'lucide-react';
import Breadcrumb from '../../shared/ui/breadcrumb';
import Table from '../../shared/ui/table';
import FormInput from '../../shared/ui/input';
import { formatDate } from '../../shared/utils/formatters';
import { getErrorMessage, toast } from '../../shared/lib/toast';
import { isSuperAdmin } from '../auth/authorization';
import { useAuthProfile } from '../auth/auth-profile-context';
import { buildCreateCompanyPayload, filterCompanies } from './companies.utils';
import { createCompany, getCompanies } from './companies.api';

const CompaniesPage = () => {
  const admin = isSuperAdmin(useAuthProfile());
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ companyCode: '', nameAr: '', nameEn: '' });
  const [error, setError] = useState('');
  const list = useQuery({
    queryKey: ['companies', 'list'],
    queryFn: ({ signal }) => getCompanies(signal),
    enabled: admin,
  });
  const mutation = useMutation({
    mutationFn: (payload) => {
      if (!admin) throw new Error('ليس لديك صلاحية للوصول إلى هذه العملية');
      return createCompany(payload);
    },
    retry: false,
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ['companies', 'list'] });
      setShowForm(false);
      setForm({ companyCode: '', nameAr: '', nameEn: '' });
      toast.success('تم إنشاء الشركة بنجاح');
    },
  });
  if (!admin)
    return (
      <div role="alert" className="rounded-xl bg-amber-50 p-5 text-amber-800">
        ليس لديك صلاحية للوصول إلى هذه العملية
      </div>
    );
  const submit = (event) => {
    event.preventDefault();
    if (mutation.isPending || list.isError || list.isPending) return;
    try {
      setError('');
      mutation.mutate(buildCreateCompanyPayload(form, list.data));
    } catch (problem) {
      setError(problem.message);
    }
  };
  const rows = filterCompanies(list.data ?? [], search);
  const columns = [
    { header: 'CompanyID', key: 'companyID' },
    { header: 'كود الشركة', key: 'companyCode' },
    { header: 'الاسم بالعربي', key: 'nameAr' },
    { header: 'الاسم بالإنجليزي', key: 'nameEn' },
    {
      header: 'الحالة',
      key: 'isActive',
      type: 'custom',
      render: (row) => (
        <span
          className={`rounded-lg px-3 py-1 text-xs font-bold ${row.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}
        >
          {row.isActive ? 'نشطة' : 'غير نشطة'}
        </span>
      ),
    },
    {
      header: 'تاريخ الإنشاء',
      key: 'createdAt',
      type: 'custom',
      render: (row) => formatDate(row.createdAt),
    },
  ];
  return (
    <div dir="rtl" className="space-y-6 p-6">
      <Breadcrumb items={[{ label: 'الإدارة' }, { label: 'إدارة الشركات' }]} />
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary/5 p-3 text-primary">
            <Building2 size={25} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">إدارة الشركات</h1>
            <p className="mt-1 text-sm text-gray-500">
              إضافة الشركات ومراجعة بياناتها
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={mutation.isPending}
          onClick={() => {
            setShowForm(true);
            setError('');
            mutation.reset();
          }}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-40"
        >
          <Plus size={17} />
          إضافة شركة
        </button>
      </header>
      {showForm && (
        <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">إضافة شركة</h2>
            <button
              type="button"
              disabled={mutation.isPending}
              aria-label="إغلاق نموذج الشركة"
              onClick={() => setShowForm(false)}
              className="rounded-lg p-2 hover:bg-gray-100"
            >
              <X size={18} />
            </button>
          </div>
          <form noValidate onSubmit={submit} className="space-y-4">
            <fieldset
              disabled={mutation.isPending}
              className="grid gap-4 sm:grid-cols-3"
            >
              <FormInput
                id="company-code"
                label="كود الشركة"
                required
                value={form.companyCode}
                dir="ltr"
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    companyCode: event.target.value.toUpperCase(),
                  }))
                }
              />
              <FormInput
                id="company-ar"
                label="الاسم بالعربي"
                required
                value={form.nameAr}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    nameAr: event.target.value,
                  }))
                }
              />
              <FormInput
                id="company-en"
                label="الاسم بالإنجليزي"
                value={form.nameEn}
                dir="ltr"
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    nameEn: event.target.value,
                  }))
                }
              />
            </fieldset>
            {(error || mutation.error) && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
              >
                {error || getErrorMessage(mutation.error, 'تعذر إنشاء الشركة')}
              </p>
            )}
            <button
              type="submit"
              disabled={mutation.isPending || list.isPending || list.isError}
              className="rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-40"
            >
              {mutation.isPending ? 'جاري الحفظ...' : 'حفظ الشركة'}
            </button>
          </form>
        </section>
      )}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-200 bg-white p-5">
        <div className="w-full sm:max-w-sm">
          <FormInput
            id="company-search"
            label="بحث بالاسم أو الكود"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <button
          type="button"
          disabled={list.isFetching}
          onClick={() => list.refetch()}
          className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2 text-sm"
        >
          <RefreshCw
            size={15}
            className={list.isFetching ? 'animate-spin' : ''}
          />
          تحديث
        </button>
      </div>
      {list.isPending ? (
        <p role="status" className="p-8 text-center text-gray-500">
          جاري تحميل الشركات...
        </p>
      ) : list.isError ? (
        <div role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">
          {getErrorMessage(list.error, 'تعذر تحميل الشركات')}{' '}
          <button
            type="button"
            className="underline"
            onClick={() => list.refetch()}
          >
            إعادة المحاولة
          </button>
        </div>
      ) : (
        <Table
          columns={columns}
          data={rows}
          emptyMessage="لا توجد شركات مطابقة للبحث"
        />
      )}
    </div>
  );
};
export default CompaniesPage;
