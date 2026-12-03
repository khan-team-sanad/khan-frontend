import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EMPTY_DRAFT } from '@/store/cartStore';
import { OptionsStep } from './OptionsStep';
import { ReviewStep } from './ReviewStep';
import { ScheduleStep } from './ScheduleStep';

/** Renders a step against a local draft, recording every patch it sends. */
function renderStep(Step, { draft: initial = {}, ...props } = {}) {
  const patches = [];
  function Harness() {
    const [draft, setDraftState] = useState({ ...EMPTY_DRAFT, ...initial });
    const setDraft = (patch) => {
      patches.push(patch);
      setDraftState((d) => ({ ...d, ...patch }));
    };
    return <Step draft={draft} setDraft={setDraft} {...props} />;
  }
  const user = userEvent.setup();
  render(<Harness />);
  return { user, patches };
}

describe('ScheduleStep (P4.4 ①)', () => {
  it('steps the duration up and down, never below 1', async () => {
    const { user } = renderStep(ScheduleStep, { draft: { rentalType: 'HOUR', duration: 1 } });
    const input = screen.getByLabelText(/المدة بعدد الساعات/);
    expect(screen.getByRole('button', { name: 'إنقاص المدة' }).disabled).toBe(true);
    await user.click(screen.getByRole('button', { name: 'زيادة المدة' }));
    await user.click(screen.getByRole('button', { name: 'زيادة المدة' }));
    expect(input.value).toBe('3');
    await user.click(screen.getByRole('button', { name: 'إنقاص المدة' }));
    expect(input.value).toBe('2');
  });

  it('ignores a non-integer or zero typed duration', async () => {
    const { user, patches } = renderStep(ScheduleStep, { draft: { duration: 2 } });
    const input = screen.getByLabelText(/المدة بعدد/);
    await user.clear(input);
    await user.type(input, '0');
    expect(patches.some((p) => p.duration === 0 || Number.isNaN(p.duration))).toBe(false);
  });

  it('caps the duration at the server maximum and clamps it when the type changes', async () => {
    const config = { maxDuration: { HOUR: 12, DAY: 3 } };
    const { user, patches } = renderStep(ScheduleStep, {
      draft: { rentalType: 'HOUR', duration: 12 },
      config,
    });
    expect(screen.getByRole('button', { name: 'زيادة المدة' }).disabled).toBe(true);
    await user.click(screen.getByRole('radio', { name: /يوم/ }));
    expect(patches.at(-1)).toEqual({ rentalType: 'DAY', duration: 3 });
    expect(screen.getByLabelText(/المدة بعدد الأيام/).value).toBe('3');
  });

  it('shows the minimum lead from config and the end time from the quote, not a local one', () => {
    renderStep(ScheduleStep, {
      draft: { startTime: '2026-12-05T10:00:00+03:00', duration: 1, rentalType: 'DAY' },
      config: { minLeadMinutes: 60 },
      quote: { startTime: '2026-12-05T10:00:00+03:00', endTime: '2026-12-07T18:30:00+03:00' },
    });
    expect(screen.getByText(/من الآن على الأقل/)).toBeTruthy();
    // 18:30 comes from the server; a local "start + 1 day" would read 10:00.
    expect(screen.getByText(/^إلى /).textContent).toMatch(/6:30/);
  });

  it('asks for a start before showing any end, and surfaces server field errors', () => {
    renderStep(ScheduleStep, {
      fieldErrors: { duration: 'المدة أطول من المسموح.' },
    });
    expect(screen.getByText('اختر موعد البداية لنحسب موعد النهاية والسعر.')).toBeTruthy();
    expect(screen.getByText('المدة أطول من المسموح.')).toBeTruthy();
    expect(screen.getByLabelText(/المدة بعدد/).getAttribute('aria-invalid')).toBe('true');
  });
});

describe('OptionsStep (P4.4 ③, C23, C63)', () => {
  it('toggles protection and the technician as switches', async () => {
    const { user, patches } = renderStep(OptionsStep);
    await user.click(screen.getByRole('switch', { name: 'الحماية' }));
    await user.click(screen.getByRole('switch', { name: 'أضف فنّياً' }));
    expect(patches).toEqual([{ protectionSelected: true }, { technicianRequested: true }]);
    expect(screen.getByRole('switch', { name: 'الحماية' }).checked).toBe(true);
  });

  it('states that protection covers minor damage only and is not refunded', () => {
    renderStep(OptionsStep);
    expect(screen.getByText(/تغطي الضرر البسيط فقط/).textContent).toMatch(/لا يُسترد/);
  });

  it('shows the fees from the quote only once selected (R3)', () => {
    const quote = { totals: { protection: 150 }, technicianFee: 300 };
    renderStep(OptionsStep, {
      draft: { protectionSelected: true, technicianRequested: true },
      quote,
    });
    expect(screen.getByText('150 ل.س')).toBeTruthy();
    expect(screen.getByText('300 ل.س')).toBeTruthy();
  });

  it('without a quote, a neutral hint replaces any figure', () => {
    renderStep(OptionsStep, { draft: { protectionSelected: true }, quote: null });
    expect(screen.getByText('نسبة من الإيجار')).toBeTruthy();
    expect(screen.getByText('أجر حسب الأدوات')).toBeTruthy();
    expect(screen.queryByText(/ل\.س/)).toBeNull();
  });

  it('is keyboard operable (Space toggles the focused switch)', async () => {
    const { user, patches } = renderStep(OptionsStep);
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('switch', { name: 'الحماية' }));
    await user.keyboard(' ');
    expect(patches).toEqual([{ protectionSelected: true }]);
  });
});

describe('ReviewStep (P4.4 ④)', () => {
  const draft = {
    ...EMPTY_DRAFT,
    rentalType: 'DAY',
    duration: 2,
    deliveryMethod: 'DELIVERY',
    returnMethod: 'COLLECTION',
    location: { lat: 33.5, lng: 36.3, addressText: 'المزرعة، بناء 12' },
    protectionSelected: true,
    technicianRequested: false,
  };

  it('summarises every choice, and each «تعديل» returns to its step', async () => {
    const goTo = [];
    const user = userEvent.setup();
    render(
      <ReviewStep
        draft={draft}
        quote={null}
        updating={false}
        goTo={(i) => goTo.push(i)}
        onRemove={() => {}}
      />,
    );
    expect(screen.getByText('المزرعة، بناء 12')).toBeTruthy();
    expect(screen.getByText('الحماية: مختارة')).toBeTruthy();
    expect(screen.getByText('الفني: غير مطلوب')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /تعديل\s*الموعد/ }));
    await user.click(screen.getByRole('button', { name: /تعديل\s*التسليم والإرجاع/ }));
    await user.click(screen.getByRole('button', { name: /تعديل\s*الخيارات/ }));
    expect(goTo).toEqual([0, 1, 2]);
  });

  it('PICKUP + SELF shows no address even if one is left in the draft (C51)', () => {
    render(
      <ReviewStep
        draft={{ ...draft, deliveryMethod: 'PICKUP', returnMethod: 'SELF' }}
        quote={null}
        updating={false}
        goTo={() => {}}
        onRemove={() => {}}
      />,
    );
    expect(screen.queryByText('المزرعة، بناء 12')).toBeNull();
  });
});
