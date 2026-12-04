import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { devState } from '@/mocks/devState';
import { MOCK_ENV } from '@/mocks/mockEnv';
import { cartService } from '@/services/bookings.service';
import { currentPath, renderApp, signInAs } from './renderApp';

/**
 * P3 acceptance criteria (CLAUDE.md §7, P3) on the real screens and the mock server.
 * Seed: مثقب (id 1, hourly 15, daily 240, deposit 1000, protection 50, has a video),
 * مكنسة صناعية (id 6) is inactive, package 1 «تركيب رفوف» = مثقب + مفك كهربائي.
 */

const searchBox = () => screen.getByRole('searchbox', { name: 'ابحث عن أداة' });
const toolLink = (name) => screen.queryByRole('link', { name });
const chip = (name) => screen.getByRole('button', { name });

function setPointer(coarse) {
  const original = window.matchMedia;
  window.matchMedia = (query) => ({
    ...original(query),
    matches: query === '(pointer: coarse)' ? coarse : false,
  });
  return () => {
    window.matchMedia = original;
  };
}

describe('Tool page: the packages that contain the tool', () => {
  it('lists each package as a link to its page', async () => {
    renderApp('/tools/1');
    const box = await screen.findByRole('region', { name: 'موجودة ضمن باقة' });
    const link = within(box).getByRole('link', { name: /تركيب رفوف/ });
    expect(link.getAttribute('href')).toBe('/packages/1');
  });

  it('shows nothing for a tool in no package', async () => {
    renderApp('/tools/2');
    expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'موجودة ضمن باقة' })).toBeNull();
  });
});

describe('P3-1: search and category live in the URL', () => {
  it('restores search and category from the URL (refresh)', async () => {
    renderApp('/tools?q=مثقب&categoryId=1');
    expect(await screen.findByRole('link', { name: 'مثقب' })).toBeTruthy();
    expect(searchBox().value).toBe('مثقب');
    expect(chip('أدوات كهربائية').getAttribute('aria-pressed')).toBe('true');
    expect(toolLink('سلم')).toBeNull();
    expect(await screen.findByText('لـ «مثقب» في قسم أدوات كهربائية')).toBeTruthy();
  });

  it('typing and picking a category update the URL; Back restores the previous view', async () => {
    const { user, router } = renderApp('/tools');
    await screen.findByRole('link', { name: 'سلم' });

    await user.click(chip('سلالم'));
    await waitFor(() => expect(currentPath(router)).toBe('/tools?categoryId=2'));
    await waitFor(() => expect(toolLink('مثقب')).toBeNull());
    expect(toolLink('سلم')).toBeTruthy();

    await user.type(searchBox(), 'مزدوج');
    await waitFor(() =>
      expect(new URLSearchParams(router.state.location.search).get('q')).toBe('مزدوج'),
    );
    await waitFor(() => expect(toolLink('سلم')).toBeNull());
    expect(toolLink('سلم مزدوج')).toBeTruthy();

    // Typing replaced the history entry, so one Back returns to the unfiltered list.
    await router.navigate(-1);
    await waitFor(() => expect(currentPath(router)).toBe('/tools'));
    expect(searchBox().value).toBe('');
    expect(await screen.findByRole('link', { name: 'مثقب' })).toBeTruthy();
  });

  it('matches Arabic letter variants (أ/ا, ة/ه)', async () => {
    renderApp('/tools?q=الة تلميع');
    expect(await screen.findByRole('link', { name: 'آلة تلميع أرضيات' })).toBeTruthy();
  });
});

describe('P3-2: inactive tools never appear', () => {
  it('is missing from the catalog', async () => {
    renderApp('/tools');
    await screen.findByRole('link', { name: 'مثقب' });
    expect(toolLink('مكنسة صناعية')).toBeNull();
  });

  it('its page shows «not found»', async () => {
    renderApp('/tools/6');
    expect(await screen.findByText('لم نجد هذه الأداة')).toBeTruthy();
  });
});

describe('P3-3: the tool page shows every G4 field exactly as the server sends it', () => {
  it('shows name, description, photos, prices, deposit, protection, video and consult', async () => {
    db.update('tools', 1, { consultPhone: MOCK_ENV.consultPhone });
    renderApp('/tools/1');
    expect(await screen.findByRole('heading', { level: 1, name: 'مثقب' })).toBeTruthy();
    expect(screen.getByText('مثقب كهربائي للخرسانة والخشب والمعدن.')).toBeTruthy();
    expect(screen.getByText('15 ل.س')).toBeTruthy();
    expect(screen.getByText('240 ل.س')).toBeTruthy();
    expect(screen.getByText('1,000 ل.س')).toBeTruthy();
    expect(screen.getByText('تُسترد عند الإرجاع السليم.')).toBeTruthy();
    // OQ-46: protection is a share of the rent, priced in the quote; no per-tool amount.
    expect(screen.getByText(/يغطي الضرر البسيط فقط/)).toBeTruthy();
    expect(screen.getByText(/يُحسب نسبةً من الإيجار/)).toBeTruthy();
    expect(screen.queryByText('50 ل.س')).toBeNull();
    expect(screen.getByLabelText('فيديو الاستخدام الآمن: مثقب')).toBeTruthy();
    // The consult number is the tool's own (OQ-08).
    expect(await screen.findByRole('link', { name: /اسأل فنّي/ })).toBeTruthy();
    // Three photos, primary first (the seed stores the primary second).
    expect(screen.getByRole('img', { name: 'مثقب، صورة 1 من 3' })).toBeTruthy();
    const primary = db.find('toolImages', (img) => img.toolId === 1 && img.isPrimary);
    expect(screen.getByRole('img', { name: 'مثقب، صورة 1 من 3' }).getAttribute('src')).toBe(
      primary.imageUrl,
    );
  });

  it('a changed server value changes the screen verbatim (no local arithmetic)', async () => {
    db.update('tools', 1, { dailyPrice: 237.5, depositAmount: 1234 });
    renderApp('/tools/1');
    expect(await screen.findByText('237.5 ل.س')).toBeTruthy();
    expect(screen.getByText('1,234 ل.س')).toBeTruthy();
  });

  it('without a video: the notice and the consult button (OQ-20)', async () => {
    renderApp('/tools/5');
    expect(await screen.findByText('لا يتوفر فيديو لهذه الأداة')).toBeTruthy();
  });

  it('the QR safety page opens straight on the video (G5)', async () => {
    renderApp('/tools/1/safety');
    expect(await screen.findByLabelText('فيديو الاستخدام الآمن: مثقب')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'صفحة الأداة' })).toBeTruthy();
  });
});

describe('P3-4: «اسأل فنّي» opens tel: on a phone and wa.me on a computer', () => {
  let restore = () => {};
  afterEach(() => restore());

  beforeEach(() => db.update('tools', 1, { consultPhone: MOCK_ENV.consultPhone }));

  it('touch device → tel:', async () => {
    restore = setPointer(true);
    renderApp('/tools/1');
    const link = await screen.findByRole('link', { name: /اسأل فنّي/ });
    expect(link.getAttribute('href')).toBe(`tel:+963${MOCK_ENV.consultPhone.slice(1)}`);
    expect(screen.getByRole('link', { name: /واتساب/ }).getAttribute('href')).toMatch(
      /^https:\/\/wa\.me\/963/,
    );
  });

  it('computer → wa.me, with the tool name in the message', async () => {
    restore = setPointer(false);
    renderApp('/tools/1');
    const link = await screen.findByRole('link', { name: /اسأل فنّي/ });
    expect(link.getAttribute('href')).toMatch(/^https:\/\/wa\.me\/963988000111\?text=/);
    expect(decodeURIComponent(link.getAttribute('href'))).toContain('مثقب');
  });

  it('the number is the tool’s own (OQ-08)', async () => {
    restore = setPointer(true);
    db.update('tools', 1, { consultPhone: '0933000999' });
    renderApp('/tools/1');
    const link = await screen.findByRole('link', { name: /اسأل فنّي/ });
    expect(link.getAttribute('href')).toBe('tel:+963933000999');
  });

  it('is hidden when the server sends no number', async () => {
    db.update('tools', 1, { consultPhone: null });
    renderApp('/tools/1');
    await screen.findByRole('heading', { level: 1, name: 'مثقب' });
    await waitFor(() => expect(screen.queryByRole('link', { name: /اسأل فنّي/ })).toBeNull());
  });
});

describe('P3-5: loading, empty and error states', () => {
  it('shows skeletons while loading', async () => {
    renderApp('/tools');
    expect(screen.getByText('جارٍ تحميل الأدوات…')).toBeTruthy();
    await screen.findByRole('link', { name: 'مثقب' });
  });

  it('shows an empty state with a way back', async () => {
    const { user, router } = renderApp('/tools?q=طائرة');
    expect(await screen.findByText('لا نتائج لـ «طائرة»')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'عرض كل الأدوات' }));
    await waitFor(() => expect(currentPath(router)).toBe('/tools'));
    expect(await screen.findByRole('link', { name: 'مثقب' })).toBeTruthy();
  });

  it('shows an error with retry when the network fails, and recovers', async () => {
    devState.set({ networkFailure: true });
    const { user } = renderApp('/tools');
    const title = await screen.findByText('تعذّر تحميل الأدوات', {}, { timeout: 4000 });
    const alert = title.closest('[role="alert"]');
    devState.set({ networkFailure: false });
    await user.click(within(alert).getByRole('button', { name: 'إعادة المحاولة' }));
    expect(await screen.findByRole('link', { name: 'مثقب' })).toBeTruthy();
  });

  it('packages list shows its error state too', async () => {
    devState.set({ networkFailure: true });
    renderApp('/packages');
    expect(await screen.findByText('تعذّر تحميل الباقات', {}, { timeout: 4000 })).toBeTruthy();
  });
});

describe('Packages and the cart (P3.7, P3.8)', () => {
  it('a package page lists its tools and its own price', async () => {
    renderApp('/packages/1');
    expect(await screen.findByRole('heading', { level: 1, name: 'تركيب رفوف' })).toBeTruthy();
    expect(screen.getByText(/أداتان/)).toBeTruthy();
    const contents = screen.getByRole('region', { name: 'الأدوات المشمولة (أداتان)' });
    expect(within(contents).getByRole('link', { name: /مثقب/ })).toBeTruthy();
    expect(within(contents).getByRole('link', { name: /مفك كهربائي/ })).toBeTruthy();
    expect(screen.getByText('350 ل.س / يوم')).toBeTruthy();
  });

  it('a visitor adding to the cart signs in first and comes back (khan-api Full)', async () => {
    const { user, router } = renderApp('/tools/1');
    await user.click(await screen.findByRole('button', { name: 'أضف إلى السلة' }));
    await waitFor(() => expect(currentPath(router)).toBe('/login?next=%2Ftools%2F1'));
  });

  it('a tool whose copies another customer holds reads «غير متوفرة» and cannot be added (OQ-37)', async () => {
    // Hadi holds both copies of the drill in his cart.
    signInAs('0922222222');
    await cartService.addTool({ toolId: 1 });
    await cartService.addTool({ toolId: 1 });
    signInAs('0911111111');
    const { user } = renderApp('/tools/1');
    const button = await screen.findByRole('button', { name: /غير متوفرة حالياً/ });
    expect(button.disabled).toBe(true);
    expect(screen.getByText('غير متاحة')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'أضف إلى السلة' })).toBeNull();
    await user.click(button);
    expect(db.table('carts')).toHaveLength(1); // Hadi's only
  });

  it('the catalog card shows the same: «غير متوفرة» in place of «احجز الآن»', async () => {
    signInAs('0922222222');
    await cartService.addTool({ toolId: 1 });
    await cartService.addTool({ toolId: 1 });
    signInAs('0911111111');
    renderApp('/tools');
    const card = (await screen.findByRole('link', { name: 'مثقب' })).closest('article');
    expect(within(card).getAllByRole('button', { name: /غير متوفرة حالياً/ })).toHaveLength(2);
    expect(within(card).queryByRole('button', { name: /احجز الآن/ })).toBeNull();
  });

  it('a customer adds a tool to the server cart and removes it', async () => {
    signInAs('0911111111');
    const { user } = renderApp('/tools/1');
    await user.click(await screen.findByRole('button', { name: 'أضف إلى السلة' }));
    expect(await screen.findByText('في السلة')).toBeTruthy();
    expect(db.table('carts')[0].items).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'إزالة' }));
    expect(await screen.findByRole('button', { name: 'أضف إلى السلة' })).toBeTruthy();
    expect(db.table('carts')).toHaveLength(0);
  });

  it('the home page renders the hero, categories, tools and packages', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: /لا تشتري أداة/ })).toBeTruthy();
    expect(await screen.findByRole('link', { name: /أدوات كهربائية/ })).toBeTruthy();
    expect(await screen.findByRole('link', { name: 'مثقب' })).toBeTruthy();
    expect(await screen.findByText(/باقة «تركيب رفوف»/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'استعرض الباقات' }).getAttribute('href')).toBe(
      '/packages',
    );
  });

  it('the home search opens the catalog with the query', async () => {
    const { user, router } = renderApp('/');
    const box = await screen.findByRole('searchbox', { name: 'ابحث عن أداة' });
    await user.type(box, 'سلم');
    await user.click(screen.getByRole('button', { name: 'بحث' }));
    await waitFor(() => expect(currentPath(router)).toBe(`/tools?q=${encodeURIComponent('سلم')}`));
  });
});
