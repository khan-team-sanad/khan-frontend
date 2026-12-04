import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToolGallery } from './ToolGallery';

const images = [
  { id: 1, url: '/a.jpg' },
  { id: 2, url: '/b.jpg' },
  { id: 3, url: '/c.jpg' },
];

describe('ToolGallery viewer', () => {
  it('opens the picture full screen, flips with the side buttons and the arrows, and closes', async () => {
    const user = userEvent.setup();
    render(<ToolGallery images={images} name="مثقب" />);

    await user.click(screen.getByRole('button', { name: 'تكبير الصورة' }));
    const dialog = screen.getByRole('dialog', { name: 'صور مثقب' });
    expect(dialog.querySelector('img').getAttribute('src')).toBe('/a.jpg');

    const inViewer = (name) =>
      [...dialog.querySelectorAll('button')].find((b) => b.getAttribute('aria-label') === name);
    await user.click(inViewer('الصورة التالية'));
    expect(dialog.querySelector('img').getAttribute('src')).toBe('/b.jpg');

    // RTL: the left arrow moves forward, the right arrow back.
    await user.keyboard('{ArrowLeft}');
    expect(dialog.querySelector('img').getAttribute('src')).toBe('/c.jpg');
    await user.keyboard('{ArrowRight}');
    expect(dialog.querySelector('img').getAttribute('src')).toBe('/b.jpg');

    await user.click(inViewer('إغلاق'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
