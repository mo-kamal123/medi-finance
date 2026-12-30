import {
  House,
  Calculator,
  CalendarRange,
  Building2,
  FolderTree,
  FileText,
  Receipt,
  Users,
  Landmark,
  BarChart3,
  BookOpen,
  Scale,
  FileCheck,
  FileClock,
  CreditCard,
  Wallet,
  Link2,
  ShieldCheck,
  Settings,
} from 'lucide-react';
import { generalAccountReports } from '../../features/reports/general-accounts/report-catalog';
import { supplierReports } from '../../features/reports/suppliers/report-catalog';
import { additionalBankReports } from '../../features/reports/banking/report-catalog';

export const links = [
  { name: 'الرئيسية', link: '/', icon: House },
  {
    // accounting
    name: 'المحاسبة',
    labelKey: 'groups.accounting',
    icon: Calculator,
    sub: [
      {
        name: 'الفترات المالية',
        link: '/financial-periods',
        icon: CalendarRange,
        alwaysShowInSidebar: true,
      },
      { name: 'شجرة الحسابات', link: '/accounts-tree', icon: FolderTree },
      { name: 'شجرة التكاليف', link: '/cost-tree', icon: FolderTree },
      {
        name: 'إعداد الأرصدة الافتتاحية',
        link: '/opening-balance-batches',
        icon: Wallet,
        alwaysShowInSidebar: true,
      },
      {
        name: 'الإقفالات المالية',
        link: '/financial-closings',
        icon: FileCheck,
      },
      // { name: 'ربط حساب بمركز تكلفة', link: '/link', icon: Link2 },
    ],
  },
  {
    // transactions
    name: 'المعاملات',
    labelKey: 'groups.transactions',
    icon: FileText,
    sub: [
      {
        name: 'الفواتير',
        labelKey: 'groups.invoices',
        icon: Receipt,
        sub: [
          {
            name: 'فواتير العملاء',
            link: '/customers-invoices',
            icon: FileCheck,
          },
          {
            name: 'فواتير الموردين',
            link: '/suppliers-invoices',
            icon: FileClock,
          },
          {
            name: 'الفواتير العامة',
            link: '/general-invoices',
            icon: FileText,
          },
          {
            name: 'فواتير المطالبات',
            link: '/batches-invoices',
            icon: FileClock,
          },
        ],
      },
      { name: 'القيود اليومية', link: '/entries', icon: FileText },
      { name: 'الصندوق', link: '/cash-transactions', icon: Wallet },
      // { name: 'الأوراق التجارية', link: '/commercial-papers', icon: FileCheck },
    ],
  },
  {
    // banking
    name: 'البنوك',
    labelKey: 'groups.banking',
    icon: Landmark,
    sub: [
      { name: 'البنوك المتاحه', link: '/banks', icon: Landmark },
      { name: 'الشيكات', link: '/cheques', icon: CreditCard },
      // { name: 'تسويات البنك', link: '/reconciliations', icon: FileCheck },
    ],
  },
  {
    // master-data
    name: 'البيانات الأساسية',
    labelKey: 'groups.masterData',
    icon: Users,
    sub: [
      { name: 'العملاء', link: '/customers', icon: Users },
      { name: 'المورديين', link: '/suppliers', icon: Users },
      { name: 'الباتشات', link: '/batches', icon: FileText },
    ],
  },
  {
    name: 'إدارة المستخدمين',
    labelKey: 'groups.userManagement',
    icon: ShieldCheck,
    sub: [
      { name: 'إدارة الشركات', link: '/companies', icon: Building2 },
      { name: 'المستخدمون', link: '/users', icon: Users },
      { name: 'الأدوار', link: '/roles', icon: ShieldCheck },
    ],
  },
  {
    // reports
    name: 'التقارير',
    labelKey: 'groups.reports',
    icon: BarChart3,
    sub: [
      {
        name: 'تقارير الموردين',
        labelKey: 'groups.supplierReports',
        icon: Users,
        sub: supplierReports.map((report) => ({
          name: report.title,
          link: `/${report.id}`,
          icon: FileText,
        })),
      },
      {
        // banking reports
        name: 'التقارير البنكية',
        labelKey: 'groups.bankingReports',
        icon: Landmark,
        sub: [
          { name: 'كشف حساب بنك', link: '/bank-statement', icon: FileText },
          { name: 'حركات البنوك', link: '/bank-transactions', icon: Receipt },
          { name: 'أرصدة البنوك', link: '/bank-balances', icon: Wallet },
          { name: 'التحويلات البنكية', link: '/bank-transfers', icon: Link2 },
          { name: 'تقرير الشيكات', link: '/cheques-report', icon: CreditCard },
          {
            name: 'الشيكات المعلقة',
            link: '/outstanding-cheques',
            icon: FileClock,
          },
          { name: 'التدفقات النقدية', link: '/cash-flow', icon: Wallet },
          ...additionalBankReports.map((report) => ({
            name: report.title,
            link: `/${report.id}`,
            icon: FileText,
          })),
        ],
      },
      {
        // General accounts reports
        name: 'الحسابات العامة',
        labelKey: 'groups.generalAccounts',
        icon: Scale,
        sub: generalAccountReports.map((report) => ({
          name: report.title,
          link: `/${report.id}`,
          icon: FileText,
        })),
      },
      {
        // accounting reports
        name: 'تقارير محاسبية',
        labelKey: 'groups.accountingReports',
        icon: BookOpen,
        sub: [
          { name: 'الاستهلاكات', link: '/consumption-report', icon: FileText },
          // { name: 'أعمار الذمم', link: '/aging-report', icon: BookOpen },
          {
            name: 'ذمم MEDICONSULT',
            link: '/mediconsult-payables',
            icon: FileText,
          },
        ],
      },
    ],
  },
  {
    name: 'الإعدادات المحاسبية',
    link: '/company-account-settings',
    icon: Settings,
  },
];

// Translate labels at render time; names and routes remain stable for permissions.
export const navigationLabel = (item, t) =>
  t(
    item.labelKey ??
      `items.${item.link === '/' ? 'home' : item.link?.slice(1)}`,
    { defaultValue: item.name }
  );
