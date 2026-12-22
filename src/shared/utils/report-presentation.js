import { formatDate } from './formatters.js';

export const reportKey = (value) =>
  String(value ?? '')
    .replace(/[^a-z0-9\u0600-\u06ff]/gi, '')
    .toLowerCase();

const terms = {
  deposit: 'إيداع',
  withdrawal: 'سحب',
  transferin: 'تحويل وارد',
  transferout: 'تحويل صادر',
  bankfees: 'رسوم بنكية',
  interest: 'فوائد',
  directdebit: 'خصم مباشر',
  standingorder: 'أمر مستديم',
  wiretransfer: 'تحويل مصرفي',
  reversal: 'عكس قيد',
  cashadjustment: 'تسوية نقدية',
  notesreceivable: 'أوراق قبض',
  notespayable: 'أوراق دفع',
  commercialpaper: 'أوراق تجارية',
  batchinvoiceclosure: 'إقفال فاتورة باتش',
  chequeunderdelivery: 'شيك تحت التسليم',
  bankreconciliation: 'تسوية بنكية',
  draft: 'مسودة',
  posted: 'مرحل',
  unposted: 'غير مرحل',
  reconciled: 'تمت المطابقة',
  unreconciled: 'غير مطابق',
  cancelled: 'ملغى',
  canceled: 'ملغى',
  voided: 'ملغى',
  issued: 'صادر',
  returned: 'مرتد',
  rejected: 'مرفوض',
  approved: 'معتمد',
  received: 'مستلم',
  collected: 'محصل',
  cleared: 'تم الصرف',
  deposited: 'مودع',
  undercollection: 'تحت التحصيل',
  underdelivery: 'تحت التسليم',
  paid: 'مسدد',
  unpaid: 'غير مسدد',
  partiallypaid: 'مسدد جزئيًا',
  open: 'مفتوح',
  closed: 'مقفل',
  pending: 'معلق',
  overdue: 'متأخر',
  current: 'حالي',
  due: 'مستحق',
  active: 'نشط',
  activated: 'نشط',
  inactive: 'غير نشط',
  deactived: 'غير نشط',
  hold: 'موقوف مؤقتًا',
  reopened: 'أعيد فتحه',
  payment: 'صرف',
  receipt: 'قبض',
  in: 'وارد',
  out: 'صادر',
  incoming: 'وارد',
  outgoing: 'صادر',
  debit: 'مدين',
  credit: 'دائن',
  internal: 'داخلي',
  external: 'خارجي',
  customer: 'عميل',
  supplier: 'مورد',
  vendor: 'مورد',
  asset: 'أصول',
  assets: 'الأصول',
  liability: 'التزامات',
  liabilities: 'الالتزامات',
  equity: 'حقوق الملكية',
  revenue: 'إيرادات',
  income: 'دخل',
  expense: 'مصروفات',
  expenses: 'المصروفات',
  cash: 'نقدي',
  cheque: 'شيك',
  check: 'شيك',
  bank: 'بنك',
  banktransfer: 'تحويل بنكي',
  transfer: 'تحويل',
  electronic: 'إلكتروني',
  wire: 'تحويل بنكي',
  manual: 'يدوي',
  system: 'النظام',
  invoice: 'فاتورة',
  salesinvoice: 'فاتورة مبيعات',
  purchaseinvoice: 'فاتورة مشتريات',
  journal: 'قيد يومية',
  journalentry: 'قيد يومية',
  cashvoucher: 'سند نقدي',
  bankcharge: 'رسوم بنكية',
  bankcharges: 'رسوم بنكية',
  adjustment: 'تسوية',
  openingbalance: 'رصيد افتتاحي',
  closingbalance: 'رصيد ختامي',
  dailyentry: 'قيد يومية',
  manualentry: 'قيد تسوية',
  closingentry: 'قيد إقفال',
  general: 'عام',
  daily: 'يومي',
  periodic: 'دوري',
  monthly: 'شهري',
  period: 'فترة',
  yearend: 'إقفال سنوي',
  annual: 'سنوي',
  summary: 'مختصر',
  detailed: 'تفصيلي',
  balances: 'أرصدة',
  transactions: 'حركات',
  statement: 'كشف حساب',
  supplierpayment: 'سداد مورد',
  supplierpayments: 'مدفوعات الموردين',
  customerreceipt: 'تحصيل عميل',
  customerreceipts: 'مقبوضات العملاء',
  vat: 'ضريبة القيمة المضافة',
  withholding: 'ضريبة الخصم والإضافة',
  withholdingtax: 'ضريبة الخصم والإضافة',
  added: 'إضافة',
  deducted: 'خصم',
  operating: 'تشغيلي',
  investing: 'استثماري',
  financing: 'تمويلي',
  asc: 'تصاعدي',
  desc: 'تنازلي',
  yes: 'نعم',
  no: 'لا',
  true: 'نعم',
  false: 'لا',
};
const currencies = {
  EGP: 'جنيه مصري',
  USD: 'دولار أمريكي',
  EUR: 'يورو',
  SAR: 'ريال سعودي',
  AED: 'درهم إماراتي',
  GBP: 'جنيه إسترليني',
  KWD: 'دينار كويتي',
  QAR: 'ريال قطري',
  BHD: 'دينار بحريني',
  OMR: 'ريال عماني',
  JOD: 'دينار أردني',
};
const moneyCodes = {
  EGP: 'ج.م.',
  USD: 'دولار',
  EUR: 'يورو',
  SAR: 'ريال',
  AED: 'درهم',
  GBP: 'إسترليني',
  KWD: 'دينار كويتي',
  QAR: 'ريال قطري',
};

export const arabicReportValue = (value, field = '') => {
  if (value == null || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'نعم' : 'لا';
  const key = reportKey(field);
  if (key === 'closuretype' && [1, 2, 3].includes(Number(value)))
    return { 1: 'شهري', 2: 'فترة', 3: 'سنوي' }[Number(value)];
  if (typeof value !== 'string') return value;
  const text = value.trim();
  if (
    /(date|at)$/.test(key) &&
    /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(text) &&
    !Number.isNaN(new Date(text).getTime())
  )
    return formatDate(text);
  if (/(currency|amount|balance|total)/.test(key) && currencies[text.toUpperCase()])
    return currencies[text.toUpperCase()];
  if (
    /(status|type|direction|method|source|classification|category)/.test(key) &&
    !/(number|code|id)$/.test(key)
  ) {
    const translated = terms[reportKey(text)];
    if (translated) return translated;
  }
  return value
    .replace(
      /\b(EGP|USD|EUR|SAR|AED|GBP|KWD|QAR)(?=[\s\u00a0])/g,
      (code) => moneyCodes[code]
    )
    .replace(
      /([\s\u00a0])(EGP|USD|EUR|SAR|AED|GBP|KWD|QAR)\b/g,
      (_, space, code) => space + moneyCodes[code]
    );
};

const words = {
  account: 'الحساب',
  accounts: 'الحسابات',
  bank: 'البنك',
  supplier: 'المورد',
  vendor: 'المورد',
  customer: 'العميل',
  party: 'الطرف',
  name: 'الاسم',
  code: 'الكود',
  number: 'الرقم',
  date: 'التاريخ',
  amount: 'المبلغ',
  balance: 'الرصيد',
  debit: 'مدين',
  credit: 'دائن',
  total: 'الإجمالي',
  net: 'الصافي',
  gross: 'الإجمالي',
  opening: 'الافتتاحي',
  closing: 'الختامي',
  remaining: 'المتبقي',
  paid: 'المسدد',
  unpaid: 'غير المسدد',
  outstanding: 'المعلق',
  cash: 'النقدي',
  flow: 'التدفق',
  position: 'الموقف',
  available: 'المتاح',
  local: 'المحلي',
  foreign: 'الأجنبي',
  currency: 'العملة',
  exchange: 'الصرف',
  rate: 'النسبة',
  journal: 'اليومية',
  entry: 'القيد',
  entries: 'القيود',
  invoice: 'الفاتورة',
  invoices: 'الفواتير',
  payment: 'السداد',
  payments: 'المدفوعات',
  receipt: 'المقبوضات',
  transaction: 'الحركة',
  transactions: 'الحركات',
  transfer: 'التحويل',
  deposit: 'الإيداع',
  cheque: 'الشيك',
  check: 'الشيك',
  voucher: 'السند',
  from: 'من',
  to: 'إلى',
  due: 'الاستحقاق',
  overdue: 'المتأخر',
  days: 'الأيام',
  day: 'اليوم',
  age: 'العمر',
  current: 'الحالي',
  previous: 'السابق',
  next: 'التالي',
  tax: 'الضريبة',
  taxable: 'الخاضع للضريبة',
  vat: 'القيمة المضافة',
  withholding: 'الخصم والإضافة',
  withheld: 'المخصوم',
  percent: 'النسبة',
  percentage: 'النسبة',
  financial: 'المالية',
  period: 'الفترة',
  cost: 'التكلفة',
  center: 'المركز',
  status: 'الحالة',
  type: 'النوع',
  description: 'البيان',
  notes: 'الملاحظات',
  reason: 'السبب',
  profit: 'الربح',
  loss: 'الخسارة',
  income: 'الدخل',
  revenue: 'الإيرادات',
  expense: 'المصروف',
  expenses: 'المصروفات',
  purchase: 'المشتريات',
  purchases: 'المشتريات',
  retained: 'المحتجزة',
  earnings: 'الأرباح',
  capital: 'رأس المال',
  reserve: 'الاحتياطي',
  reserves: 'الاحتياطيات',
  dividend: 'التوزيعات',
  dividends: 'توزيعات الأرباح',
  operating: 'التشغيلية',
  investing: 'الاستثمارية',
  financing: 'التمويلية',
  activities: 'الأنشطة',
  section: 'القسم',
  sections: 'الأقسام',
  details: 'التفاصيل',
  rows: 'الصفوف',
  difference: 'الفرق',
  differences: 'الفروق',
  adjustment: 'التسوية',
  adjustments: 'التسويات',
  charges: 'الرسوم',
  fee: 'الرسم',
  fees: 'الرسوم',
  commission: 'العمولة',
  reconciled: 'المطابق',
  unreconciled: 'غير المطابق',
  statement: 'الكشف',
  settlement: 'التسوية',
  settlements: 'التسويات',
  count: 'العدد',
  value: 'القيمة',
  minimum: 'الحد الأدنى',
  maximum: 'الحد الأعلى',
  min: 'الأدنى',
  max: 'الأعلى',
  start: 'البداية',
  end: 'النهاية',
  beginning: 'البداية',
  ending: 'النهاية',
  document: 'المستند',
  reference: 'المرجع',
  beneficiary: 'المستفيد',
  source: 'المصدر',
  target: 'الوجهة',
  direction: 'الاتجاه',
  method: 'الطريقة',
  issued: 'الصادرة',
  returned: 'المرتدة',
  void: 'الإلغاء',
  voided: 'الملغاة',
  canceled: 'الملغاة',
  cancelled: 'الملغاة',
  message: 'الرسالة',
  errors: 'الأخطاء',
  batch: 'الباتش',
  classification: 'التصنيف',
  category: 'التصنيف',
  provider: 'المورد',
  importance: 'الأهمية',
  level: 'المستوى',
  governorate: 'المحافظة',
  network: 'الشبكة',
  asset: 'الأصل',
  assets: 'الأصول',
  liability: 'الالتزام',
  liabilities: 'الالتزامات',
  equity: 'حقوق الملكية',
  change: 'التغير',
  changes: 'التغيرات',
  movement: 'الحركة',
  movements: 'الحركات',
};
export const arabicReportHeader = (value) => {
  const text = String(value ?? '');
  if (/[\u0600-\u06ff]/.test(text)) return text;
  const tokens = text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-zA-Z])(\d)/g, '$1 $2')
    .replace(/(\d)([a-zA-Z])/g, '$1 $2')
    .split(/[\s_.-]+/)
    .filter(Boolean);
  const translated = tokens
    .filter(
      (token) => !['ar', 'en', 'id', 'is', 'has'].includes(token.toLowerCase())
    )
    .map((token) => (/^\d+$/.test(token) ? token : words[token.toLowerCase()]));
  return translated.length && translated.every(Boolean)
    ? translated.join(' ')
    : 'بيانات إضافية';
};

const hidden = new Set([
  'success',
  'pagenumber',
  'pagesize',
  'totalpages',
  'totalcount',
  'hasnextpage',
  'haspreviouspage',
  'createdby',
  'updatedby',
  'createdat',
  'updatedat',
  'deletedat',
  'tenantid',
  'companyid',
  'rowversion',
  'concurrencystamp',
  'idempotencykey',
  'haschildren',
  'isheader',
  'isleaf',
  'isfinal',
  'lockedinjournal',
  'parentid',
  'level',
  'endpoint',
  'url',
  'httpmethod',
  'filepath',
  'attachment',
  'attachments',
]);
export const isTechnicalReportField = (field, record = {}) => {
  const key = reportKey(field);
  if (hidden.has(key)) return true;
  if (/(id|guid)$/.test(key) && !/(paid|valid)$/.test(key)) {
    // Generated journal identifiers remain useful when the server returns no business number.
    if (/^(closing|opening).*entryid$/.test(key))
      return Object.keys(record).some(
        (other) =>
          reportKey(other) === key.replace(/id$/, 'number') &&
          record[other] != null &&
          record[other] !== ''
      );
    return true;
  }
  return false;
};

const secondary = new Set([
  'partycode',
  'category',
  'categoryname',
  'providerclass',
  'providerclassname',
  'importancelevel',
  'importancelevelname',
  'governorate',
  'governoratename',
  'network',
  'operation',
  'providertype',
  'financialperiodname',
  'costcentername',
  'sourcetype',
  'sourcetypename',
  'isoverdue',
  'outstandingcheques',
  'outstandingdeposits',
  'pendingtransfers',
  'chargestotal',
]);
export const reportColumnGroups = (keys, limit = 8) => {
  const priority = (key) => {
    const normalized = reportKey(key).replace(/(ar|en)$/, '');
    if (secondary.has(normalized)) return 20;
    if (/(code|number)$/.test(normalized)) return 0;
    if (/name$/.test(normalized)) return 1;
    if (/(closingbalance|netbalance|runningbalance)$/.test(normalized))
      return 2;
    if (/(date|at)$/.test(normalized)) return 3;
    if (
      /(amount|debit|credit|balance|total|netprofit|netincome|netcashflow)/.test(normalized)
    )
      return 4;
    if (/(status|type|direction|currency)/.test(normalized)) return 5;
    if (/(description|days|reason)/.test(normalized)) return 6;
    return 10;
  };
  const candidates = keys
    .map((key, index) => ({ key, index, priority: priority(key) }))
    .sort((a, b) => a.priority - b.priority || a.index - b.index);
  const chosen = new Set(
    candidates
      .filter((item) => item.priority < 10)
      .slice(0, limit)
      .map((item) => item.key)
  );
  if (!chosen.size)
    for (const item of candidates.slice(0, Math.min(limit, 3)))
      chosen.add(item.key);
  return {
    primary: keys.filter((key) => chosen.has(key)),
    secondary: keys.filter((key) => !chosen.has(key)),
  };
};
