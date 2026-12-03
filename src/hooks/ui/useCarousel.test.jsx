import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useCarousel } from './useCarousel';

/** jsdom has no layout: give the track and its slides sizes (3 slides of 300 + 20 gap). */
function layout(track, { scrollLeft }) {
  Object.defineProperties(track, {
    scrollWidth: { configurable: true, value: 940 },
    clientWidth: { configurable: true, value: 300 },
    scrollLeft: { configurable: true, writable: true, value: scrollLeft },
  });
  track.style.columnGap = '20px';
  track.firstElementChild.getBoundingClientRect = () => ({ width: 300 });
  track.scrollBy = vi.fn();
  track.scrollTo = vi.fn();
}

function Harness() {
  const c = useCarousel(3);
  return (
    <div>
      <ul ref={c.trackRef} data-testid="track">
        <li>1</li>
        <li>2</li>
        <li>3</li>
      </ul>
      <output data-testid="state">{`${c.index}|${c.canPrev}|${c.canNext}`}</output>
      <button type="button" onClick={c.next}>
        next
      </button>
      <button type="button" onClick={c.prev}>
        prev
      </button>
      <button type="button" onClick={() => c.goTo(2)}>
        last
      </button>
    </div>
  );
}

async function scrollTo(track, scrollLeft) {
  track.scrollLeft = scrollLeft;
  fireEvent.scroll(track);
  await act(() => new Promise((r) => requestAnimationFrame(r)));
}

describe('useCarousel (RTL scroll-snap)', () => {
  it('tracks the slide and the ends from a negative RTL scroll offset', async () => {
    render(<Harness />);
    const track = screen.getByTestId('track');
    layout(track, { scrollLeft: 0 });

    await scrollTo(track, 0);
    expect(screen.getByTestId('state').textContent).toBe('0|false|true');

    await scrollTo(track, -320);
    expect(screen.getByTestId('state').textContent).toBe('1|true|true');

    await scrollTo(track, -(940 - 300));
    expect(screen.getByTestId('state').textContent).toBe('2|true|false');
  });

  it('moves forward to the left by one slide and back to the right', () => {
    render(<Harness />);
    const track = screen.getByTestId('track');
    layout(track, { scrollLeft: 0 });

    fireEvent.click(screen.getByText('next'));
    expect(track.scrollBy).toHaveBeenCalledWith(expect.objectContaining({ left: -320 }));
    fireEvent.click(screen.getByText('prev'));
    expect(track.scrollBy).toHaveBeenLastCalledWith(expect.objectContaining({ left: 320 }));
    fireEvent.click(screen.getByText('last'));
    expect(track.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ left: -640 }));
  });
});
