import { describe, expect, it } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { API } from '@/mocks/handlers/respond';
import { db } from '@/mocks/db';
import { server } from './msw-server';
import { renderApp, signInAs } from './renderApp';

/**
 * Progressive loading: a screen shows each part as soon as its own data arrives, and a
 * slow or failed request never holds back the rest (NFR-08, R8).
 */
const ADMIN = '0900000000';
const LAILA = '0933333333';
const never = () => delay('infinite');

describe('Admin board: each part loads on its own', () => {
  it('a slow part does not hold back the others', async () => {
    server.use(http.get(`${API}/admin/technician-assignments`, never));
    signInAs(ADMIN);
    renderApp('/admin');
    const waiting = await screen.findByRole('region', { name: /بانتظار التسليم/ });
    expect(await within(waiting).findByText('KH-1004')).toBeTruthy();
    const requests = screen.getByRole('region', { name: /طلبات فني مفتوحة/ });
    expect(within(requests).getByRole('status', { name: 'جارٍ تحميل طلبات الفني' })).toBeTruthy();
  });

  it('a failed part shows a retry in its own card only', async () => {
    server.use(
      http.get(`${API}/admin/technician-assignments`, () =>
        HttpResponse.json({ message: 'boom', statusCode: 500 }, { status: 500 }),
      ),
    );
    signInAs(ADMIN);
    renderApp('/admin');
    const requests = await screen.findByRole('region', { name: /طلبات فني مفتوحة/ });
    expect(
      await within(requests).findByText('تعذّر تحميل الطلبات.', {}, { timeout: 8000 }),
    ).toBeTruthy();
    const waiting = screen.getByRole('region', { name: /بانتظار التسليم/ });
    expect(await within(waiting).findByText('KH-1004')).toBeTruthy();
  }, 15000);
});

describe('Tool and package pages open at once from the list', () => {
  it('the tool page shows the card fields while the details load', async () => {
    server.use(http.get(`${API}/tools/:id`, never));
    const { user } = renderApp('/tools');
    const name = db.findById('tools', 1).name;
    await user.click(await screen.findByRole('link', { name }));
    expect(await screen.findByRole('heading', { level: 1, name })).toBeTruthy();
    expect(screen.getByRole('status', { name: 'جارٍ تحميل التفاصيل' })).toBeTruthy();
  });

  it('pointing at a tool card starts loading its details before the click', async () => {
    const seen = [];
    server.events.on('request:start', ({ request }) => seen.push(new URL(request.url).pathname));
    renderApp('/tools');
    const name = db.findById('tools', 1).name;
    fireEvent.mouseEnter(await screen.findByRole('link', { name }));
    await waitFor(() => expect(seen).toContain(`${API}/tools/1`));
    server.events.removeAllListeners();
  });
});

describe('Owner earnings: totals and list load apart', () => {
  it('a slow summary does not hold back the earnings list', async () => {
    server.use(http.get(`${API}/owner-earnings/my/summary`, never));
    signInAs(LAILA);
    renderApp('/owner/earnings');
    const pending = await screen.findByRole('region', { name: 'مستحقة' });
    expect(within(pending).getAllByText(/ل\.س/).length).toBeGreaterThan(0);
  });
});
