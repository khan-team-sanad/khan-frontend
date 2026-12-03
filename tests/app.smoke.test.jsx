import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '@/App';

function visit(path) {
  window.history.pushState({}, '', path);
  return render(<App />);
}

describe('App smoke test (P1.10, P1.11)', () => {
  it('renders the home page inside the main layout', async () => {
    visit('/');
    expect(await screen.findByRole('banner')).toBeTruthy();
    expect(screen.getByRole('main')).toBeTruthy();
    expect(await screen.findByRole('heading', { level: 1, name: /لا تشتري أداة/ })).toBeTruthy();
  });

  it('renders the 404 page for unknown paths', async () => {
    visit('/no-such-page');
    expect(await screen.findByText('لم نجد هذه الصفحة')).toBeTruthy();
  });

  it('renders the 403 page', async () => {
    visit('/403');
    expect(await screen.findByText('لا تملك صلاحية الوصول إلى هذه الصفحة')).toBeTruthy();
  });

  it('renders the /dev/ui gallery in development', async () => {
    visit('/dev/ui');
    expect(await screen.findByRole('heading', { name: 'مكتبة المكوّنات' })).toBeTruthy();
  });
});
