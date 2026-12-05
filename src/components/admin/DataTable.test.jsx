import { afterEach, describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { DataTable } from './DataTable';

const original = window.matchMedia;
const phone = (matches) => {
  window.matchMedia = (query) => ({
    matches,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
};
afterEach(() => {
  window.matchMedia = original;
});

const props = {
  query: { isPending: false, isError: false, refetch: () => {} },
  rows: [{ id: 1, name: 'مثقاب', price: '150', act: 'تعديل' }],
  columns: [
    { key: 'name', header: 'الأداة', cell: (r) => r.name },
    { key: 'price', header: 'اليوم', cell: (r) => r.price },
    { key: 'act', header: '', cell: (r) => <button type="button">{r.act}</button> },
  ],
  empty: { icon: null, title: 'لا شيء' },
  caption: 'الأدوات',
};

describe('DataTable on phones', () => {
  it('shows each row as a card: title, labelled values, actions', () => {
    phone(true);
    render(<DataTable {...props} />);
    expect(screen.queryByRole('table')).toBeNull();
    const card = screen.getByRole('listitem');
    expect(within(card).getByText('مثقاب')).toBeTruthy();
    expect(within(card).getByText('اليوم')).toBeTruthy();
    expect(within(card).getByRole('button', { name: 'تعديل' })).toBeTruthy();
  });

  it('keeps the table on wider screens', () => {
    phone(false);
    render(<DataTable {...props} />);
    expect(screen.getByRole('table')).toBeTruthy();
  });
});
