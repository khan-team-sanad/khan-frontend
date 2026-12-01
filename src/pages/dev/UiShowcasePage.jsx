import { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { BOOKING_STATUS } from '@/constants/bookingStatus';
import { TOOL_UNIT_STATUS } from '@/constants/toolUnitStatus';
import { DAMAGE_LEVEL } from '@/constants/damageLevel';
import { TECHNICIAN_REQUEST_STATUS } from '@/constants/technicianRequestStatus';
import { EARNING_STATUS } from '@/constants/earningStatus';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { toast } from '@/store/uiStore';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Checkbox } from '@/components/ui/Checkbox';
import { RadioGroup } from '@/components/ui/Radio';
import { Switch } from '@/components/ui/Switch';
import { Modal } from '@/components/ui/Modal';
import { Drawer } from '@/components/ui/Drawer';
import { Card, CardTitle } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { Pagination } from '@/components/ui/Pagination';
import { Spinner } from '@/components/ui/Spinner';
import { Skeleton, SkeletonList } from '@/components/ui/Skeleton';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Countdown } from '@/components/ui/Countdown';
import { DateTimePicker } from '@/components/ui/DateTimePicker';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { PriceBreakdown } from '@/components/common/PriceBreakdown';
import { MoneyInput } from '@/components/common/MoneyInput';
import { Logo } from '@/components/layout/Logo';

/** Sample server payload: every amount below is a literal, as a server would send it. */
const SAMPLE_BREAKDOWN = {
  sections: [
    {
      id: 'rent',
      title: 'الإيجار',
      lines: [
        { id: 'drill', label: 'مثقب', description: 'يومان', amount: 480 },
        { id: 'pkg', label: 'باقة تركيب رفوف', description: 'يومان', amount: 700 },
      ],
    },
    {
      id: 'deposits',
      title: 'الودائع (تُسترد عند الإرجاع السليم)',
      lines: [
        { id: 'd1', label: 'وديعة المثقب', amount: 1000 },
        { id: 'd2', label: 'ودائع أدوات الباقة', amount: 1500 },
      ],
    },
    {
      id: 'services',
      title: 'الخدمات',
      lines: [
        {
          id: 'prot',
          label: 'الحماية',
          description: 'تغطي الضرر البسيط فقط، وغير مستردة',
          amount: 120,
        },
        { id: 'deliv', label: 'التوصيل', description: '4.2 كم', amount: 3000 },
        { id: 'tech', label: 'أجر الفني', amount: 2000 },
      ],
    },
  ],
  total: { label: 'الإجمالي', amount: 8800 },
  payable: {
    label: 'المبلغ المطلوب نقداً عند التسليم',
    amount: 8800,
    description: 'مقرّب لأقرب 5 ليرات',
  },
};

const COLOR_TOKENS = [
  ['ink', 'bg-ink'],
  ['ink-muted', 'bg-ink-muted'],
  ['stone', 'bg-stone'],
  ['stone-line', 'bg-stone-line'],
  ['teal', 'bg-teal'],
  ['teal-700', 'bg-teal-700'],
  ['teal-300', 'bg-teal-300'],
  ['teal-50', 'bg-teal-50'],
  ['orange', 'bg-orange'],
  ['orange-700', 'bg-orange-700'],
  ['status-available', 'bg-status-available'],
  ['status-availableBg', 'bg-status-availableBg'],
  ['status-rented', 'bg-status-rented'],
  ['status-rentedBg', 'bg-status-rentedBg'],
  ['status-danger', 'bg-status-danger'],
  ['status-dangerBg', 'bg-status-dangerBg'],
];

function Section({ title, children }) {
  return (
    <section className="space-y-4">
      <h2 className="border-b border-stone-line pb-2 text-heading">{title}</h2>
      {children}
    </section>
  );
}

/** Internal component gallery (P1.13). Development builds only. */
export default function UiShowcasePage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tab, setTab] = useState('current');
  const [page, setPage] = useState(3);
  const [radio, setRadio] = useState(DELIVERY_METHOD.PICKUP);
  const [rental, setRental] = useState(RENTAL_TYPE.DAY);
  const [switchOn, setSwitchOn] = useState(true);
  const [money, setMoney] = useState(25);
  const [when, setWhen] = useState(null);
  const [stale, setStale] = useState(false);
  const deadlines = useMemo(
    () => ({
      long: new Date(Date.now() + 15 * 60_000).toISOString(),
      short: new Date(Date.now() + 65_000).toISOString(),
    }),
    [],
  );

  return (
    <div className="mx-auto max-w-5xl space-y-12 p-4 sm:p-8">
      <header className="space-y-2">
        <h1 className="text-display">مكتبة المكوّنات</h1>
        <p className="text-ink-muted">
          صفحة داخلية للمراجعة البصرية مقابل دليل الهوية 1.1. تظهر في بيئة التطوير فقط. تُعرض هنا
          أزرار أساسية متعددة للمقارنة، أما الشاشات الحقيقية ففيها زر برتقالي واحد.
        </p>
      </header>

      <Section title="الشعار">
        <div className="flex flex-wrap items-end gap-8">
          <Logo variant="mark" />
          <Logo width={96} />
          <Logo width={200} withTagline />
        </div>
        <div className="mt-6 flex flex-wrap gap-4">
          <div className="rounded-card bg-orange p-6">
            <Logo width={96} className="text-ink" />
          </div>
          <div className="rounded-card bg-teal p-6">
            <Logo width={96} className="text-ink" />
          </div>
          <div className="rounded-card bg-ink p-6">
            <Logo width={96} className="text-stone" />
          </div>
        </div>
        <p className="mt-4 text-caption text-orange-700">
          مؤقت: الأشكال مستخرجة من ملف الهوية PDF، وتُستبدل بملفات المصمم النهائية (OQ-31).
        </p>
      </Section>

      <Section title="الألوان">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {COLOR_TOKENS.map(([name, bg]) => (
            <li
              key={name}
              className="overflow-hidden rounded-control border border-stone-line bg-white"
            >
              <span className={`block h-14 ${bg}`} aria-hidden="true" />
              <span className="block p-2 text-caption" dir="ltr">
                {name}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="الخطوط">
        <p className="text-display">عنوان رئيسي 40</p>
        <p className="text-heading">عنوان 24</p>
        <p className="text-body">
          نص أساسي 16: استأجر المثقب بسعر 15 ل.س للساعة، أو 240 ل.س لليوم.
        </p>
        <p className="text-caption">تعليق 13</p>
        <p className="text-ink-muted">نص ثانوي بلون ink-muted</p>
        <p>
          <a href="#links">رابط بلون teal-700</a>
        </p>
      </Section>

      <Section title="الأزرار">
        <div className="flex flex-wrap items-center gap-3">
          <Button>أساسي</Button>
          <Button variant="secondary">ثانوي</Button>
          <Button variant="quiet">هادئ</Button>
          <Button variant="link">رابط</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">صغير</Button>
          <Button size="lg">كبير</Button>
          <Button loading loadingText="جارٍ الحفظ…">
            حفظ
          </Button>
          <Button disabled>معطّل</Button>
          <Button variant="secondary" startIcon={<Plus className="h-4 w-4" aria-hidden="true" />}>
            بأيقونة
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <IconButton label="بحث" icon={<Search className="h-5 w-5" />} />
          <IconButton label="حذف" variant="outline" icon={<Trash2 className="h-5 w-5" />} />
          <IconButton label="إضافة" variant="secondary" icon={<Plus className="h-5 w-5" />} />
        </div>
      </Section>

      <Section title="حقول النماذج">
        <div className="grid gap-6 md:grid-cols-2">
          <Input label="الاسم" placeholder="اختياري" hint="يظهر في حجوزاتك" />
          <Input
            label="رقم الموبايل"
            dir="ltr"
            defaultValue="0912345678"
            readOnly
            hint="للقراءة فقط"
          />
          <Input
            label="كود التحقق"
            dir="ltr"
            required
            error="كود التحقق غير صحيح."
            defaultValue="12345"
          />
          <Input label="حقل معطّل" disabled defaultValue="غير متاح" />
          <Textarea label="ملاحظات" placeholder="حالة الأداة عند التسليم" />
          <Select
            label="القسم"
            placeholder="كل الأقسام"
            options={[
              { value: '1', label: 'أدوات كهربائية' },
              { value: '2', label: 'سلالم' },
              { value: '3', label: 'تنظيف' },
            ]}
          />
          <MoneyInput label="سعر اليوم" value={money} onChange={setMoney} />
          <MoneyInput
            label="مبلغ خاطئ (27)"
            value={27}
            onChange={() => {}}
            error="يجب أن يكون المبلغ من مضاعفات 5."
          />
          <DateTimePicker
            label="موعد البداية"
            value={when}
            onChange={setWhen}
            min={new Date().toISOString()}
          />
          <div className="space-y-2 rounded-control bg-white p-3 text-caption" dir="ltr">
            ISO: {when ?? '—'}
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <Checkbox label="أوافق على شروط الاستخدام" defaultChecked />
          <Checkbox label="خيار معطّل" disabled />
          <RadioGroup
            name="rental"
            legend="نوع الإيجار"
            value={rental}
            onChange={setRental}
            options={RENTAL_TYPE.values.map((v) => ({ value: v, label: RENTAL_TYPE.label(v) }))}
          />
          <RadioGroup
            name="delivery"
            legend="طريقة التسليم"
            variant="cards"
            value={radio}
            onChange={setRadio}
            options={[
              {
                value: DELIVERY_METHOD.PICKUP,
                label: DELIVERY_METHOD.label(DELIVERY_METHOD.PICKUP),
                description: 'من مقر الشركة',
              },
              {
                value: DELIVERY_METHOD.DELIVERY,
                label: DELIVERY_METHOD.label(DELIVERY_METHOD.DELIVERY),
                description: 'إلى عنوانك، برسوم حسب المسافة',
              },
            ]}
          />
          <Switch
            label="أضف فني"
            description="فني يزورك لتركيب الأداة أو تشغيلها"
            checked={switchOn}
            onChange={setSwitchOn}
          />
        </div>
      </Section>

      <Section title="شارات الحالة">
        {[
          ['الحجز', STATUS_DOMAIN.BOOKING, BOOKING_STATUS.values],
          ['القطعة', STATUS_DOMAIN.UNIT, TOOL_UNIT_STATUS.values],
          ['الضرر', STATUS_DOMAIN.DAMAGE, DAMAGE_LEVEL.values],
          ['طلب الفني', STATUS_DOMAIN.TECH_REQUEST, TECHNICIAN_REQUEST_STATUS.values],
          ['الربح', STATUS_DOMAIN.EARNING, EARNING_STATUS.values],
        ].map(([title, domain, values]) => (
          <div key={domain} className="flex flex-wrap items-center gap-2">
            <span className="w-24 text-caption text-ink-muted">{title}</span>
            {values.map((v) => (
              <StatusBadge key={v} domain={domain} value={v} />
            ))}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-24 text-caption text-ink-muted">قيمة مجهولة</span>
          <StatusBadge domain={STATUS_DOMAIN.BOOKING} value="SOMETHING_NEW" />
          <Badge tone="neutral">شارة محايدة</Badge>
        </div>
      </Section>

      <Section title="الأسعار">
        <div className="flex flex-wrap items-center gap-6">
          <PriceDisplay amount={15} unit="/ الساعة" />
          <PriceDisplay amount={240} unit="/ اليوم" size="lg" />
          <PriceDisplay amount={1250000} size="sm" />
          <PriceDisplay amount={null} />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <PriceBreakdown title="تفاصيل السعر" {...SAMPLE_BREAKDOWN} stale={stale} />
          <div className="space-y-3">
            <Switch label="محاكاة إعادة حساب العرض (باهت)" checked={stale} onChange={setStale} />
            <p className="text-caption text-ink-muted">
              المكوّن يعرض السطور والإجمالي كما يرسلها الخادم، ولا يجمع شيئاً.
            </p>
          </div>
        </div>
      </Section>

      <Section title="البطاقات والتبويبات والصفحات">
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardTitle>بطاقة</CardTitle>
            <p className="mt-2 text-ink-muted">حاوية بحواف 16 بكسل وإطار stone-line.</p>
          </Card>
          <Card>
            <Tabs
              label="حجوزاتي"
              value={tab}
              onChange={setTab}
              tabs={[
                { value: 'current', label: 'الحالية', count: 2 },
                { value: 'past', label: 'السابقة', count: 7 },
              ]}
            >
              <p>{tab === 'current' ? 'الحجوزات الحالية' : 'الحجوزات السابقة'}</p>
            </Tabs>
          </Card>
        </div>
        <Pagination page={page} pageCount={12} onChange={setPage} />
      </Section>

      <Section title="حالات التحميل والفراغ والخطأ">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <div className="space-y-3">
              <Skeleton className="h-32 w-full" />
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-5 w-1/3" />
            </div>
          </Card>
          <EmptyState
            title="لا حجوزات بعد"
            description="حين تحجز أداة ستظهر هنا."
            action={<Button variant="secondary">تصفّح الأدوات</Button>}
          />
          <ErrorState
            error={{ message: 'تعذّر الاتصال بالخادم. تحقّق من الإنترنت وأعد المحاولة.' }}
            onRetry={() => {}}
          />
        </div>
        <div className="flex items-center gap-6">
          <Spinner label="جارٍ التحميل" />
          <Spinner size="lg" />
        </div>
        <SkeletonList rows={2} rowClassName="h-12" />
      </Section>

      <Section title="العدّاد">
        <div className="flex flex-wrap gap-6">
          <Countdown until={deadlines.long} label="يمكنك الإلغاء خلال" />
          <Countdown until={deadlines.short} label="تنتهي المهلة خلال" />
          <Countdown until={new Date(Date.now() - 1000).toISOString()} label="—" />
        </div>
      </Section>

      <Section title="النوافذ والتنبيهات">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            نافذة تأكيد
          </Button>
          <Button variant="quiet" onClick={() => setDrawerOpen(true)}>
            قائمة جانبية
          </Button>
          <Button variant="quiet" onClick={() => toast.success('تم الحفظ', 'حُفظت التغييرات.')}>
            تنبيه نجاح
          </Button>
          <Button variant="quiet" onClick={() => toast.error('تعذّر الحفظ', 'أعد المحاولة.')}>
            تنبيه خطأ
          </Button>
          <Button variant="quiet" onClick={() => toast.info('معلومة', 'تُحدَّث القائمة كل 30 ثانية.')}>
            تنبيه معلومة
          </Button>
        </div>
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="إلغاء الحجز"
          description="هل تريد إلغاء الحجز KH-1042؟ لا يمكن التراجع."
          footer={
            <>
              <Button variant="quiet" onClick={() => setModalOpen(false)}>
                تراجع
              </Button>
              <Button onClick={() => setModalOpen(false)}>نعم، ألغِ الحجز</Button>
            </>
          }
        >
          <p>تُغلق النافذة بزر Esc أو بالنقر خارجها، والتركيز محبوس داخلها.</p>
        </Modal>
        <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="القائمة">
          <p>محتوى القائمة الجانبية.</p>
        </Drawer>
      </Section>
    </div>
  );
}
