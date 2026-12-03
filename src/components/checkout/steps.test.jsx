import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import cartSample from '../../../docs/reports/samples/cart-sample.json';
import { mapCart } from '@/api/mappers/cart';
import { EMPTY_DRAFT } from '@/store/cartStore';
import { OptionsStep } from './OptionsStep';
import { RentalStep } from './RentalStep';
import { ReviewStep } from './ReviewStep';

const cart = mapCart(cartSample.data);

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

describe('RentalStep (khan-api Full: type and duration, no start time)', () => {
  it('switches the type and shows the server rates as sent (R3)', async () => {
    const { user, patches } = renderStep(RentalStep, { summary: cart.summary });
    expect(screen.getByText('300 ل.س')).toBeTruthy();
    expect(screen.getByText('100 ل.س')).toBeTruthy();
    expect(screen.getByLabelText(/عدد الأيام/)).toBeTruthy();
    await user.click(screen.getByRole('radio', { name: /بالساعة/ }));
    expect(patches.at(-1)).toEqual({ rentalType: 'HOUR' });
    expect(screen.getByLabelText(/عدد الساعات/)).toBeTruthy();
  });

  it('takes a typed duration, says the clock starts at handover, and shows server errors', async () => {
    const { user, patches } = renderStep(RentalStep, {
      fieldErrors: { duration: 'المدة أطول من المسموح.' },
    });
    const input = screen.getByLabelText(/عدد الأيام/);
    await user.clear(input);
    await user.type(input, '3');
    expect(patches.at(-1)).toEqual({ duration: 3 });
    expect(screen.getByText(/يبدأ الوقت حين تستلم الأدوات/)).toBeTruthy();
    expect(screen.getByText('المدة أطول من المسموح.')).toBeTruthy();
    expect(screen.queryByLabelText(/موعد البداية/)).toBeNull();
  });
});

describe('OptionsStep (C23, C63, khan-api Full summary)', () => {
  it('toggles protection and the technician as switches', async () => {
    const { user, patches } = renderStep(OptionsStep, { summary: cart.summary });
    await user.click(screen.getByRole('switch', { name: 'الحماية' }));
    await user.click(screen.getByRole('switch', { name: 'أضف فنّياً' }));
    expect(patches).toEqual([{ protectionSelected: true }, { technicianRequested: true }]);
    expect(screen.getByRole('switch', { name: 'الحماية' }).checked).toBe(true);
  });

  it('states that protection covers minor damage only and is not refunded', () => {
    renderStep(OptionsStep);
    expect(screen.getByText(/تغطي الضرر البسيط فقط/).textContent).toMatch(/لا يُسترد/);
  });

  it('shows the protection percentage and the technician fee from the server (R3)', () => {
    renderStep(OptionsStep, { summary: cart.summary });
    expect(screen.getByText('10٪ من الإيجار')).toBeTruthy();
    expect(screen.getByText('500 ل.س')).toBeTruthy();
  });

  it('disables the technician when the tools do not support it', () => {
    renderStep(OptionsStep, { summary: { ...cart.summary, technicianAvailable: false } });
    expect(screen.getByRole('switch', { name: 'أضف فنّياً' }).disabled).toBe(true);
    expect(screen.getByText('غير متاح لهذه الأدوات')).toBeTruthy();
  });

  it('without a summary, neutral hints replace any figure', () => {
    renderStep(OptionsStep, { summary: null });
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

describe('ReviewStep (khan-api Full)', () => {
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
    render(<ReviewStep draft={draft} cart={cart} goTo={(i) => goTo.push(i)} />);
    expect(screen.getByText('المزرعة، بناء 12')).toBeTruthy();
    expect(screen.getByText('الحماية: مختارة')).toBeTruthy();
    expect(screen.getByText('الفني: غير مطلوب')).toBeTruthy();
    expect(screen.getByText('منشار كهربائي')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: /تعديل\s*التسليم والإرجاع/ }));
    await user.click(screen.getByRole('button', { name: /تعديل\s*الإيجار/ }));
    await user.click(screen.getByRole('button', { name: /تعديل\s*الخيارات/ }));
    expect(goTo).toEqual([0, 1, 1]);
  });

  it('shows the rate and the duration, never a total computed here (R3)', () => {
    render(<ReviewStep draft={draft} cart={cart} goTo={() => {}} />);
    expect(screen.getByText(/سعر الإيجار/).textContent).toMatch(/300/);
    expect(screen.getByText(/سعر الإيجار/).textContent).toMatch(/يومان|2/);
    // 2 days × 300 would be 600: it must not appear.
    expect(screen.queryByText(/600/)).toBeNull();
  });

  it('PICKUP + SELF shows no address even if one is left in the draft (C51)', () => {
    render(
      <ReviewStep
        draft={{ ...draft, deliveryMethod: 'PICKUP', returnMethod: 'SELF' }}
        cart={cart}
        goTo={() => {}}
      />,
    );
    expect(screen.queryByText('المزرعة، بناء 12')).toBeNull();
  });

  it('explains a 409 cart change from the server', () => {
    render(
      <ReviewStep
        draft={draft}
        cart={cart}
        conflict={{
          removedTools: [{ toolId: 1, name: 'مثقب', unavailableCount: 1 }],
          splitPackages: [{ packageId: 2, name: 'تركيب رفوف' }],
          cart,
        }}
        goTo={() => {}}
      />,
    );
    expect(screen.getByRole('alert').textContent).toMatch(/مثقب/);
    expect(screen.getByRole('alert').textContent).toMatch(/تركيب رفوف/);
  });
});
