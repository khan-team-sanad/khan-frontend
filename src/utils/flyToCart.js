/**
 * «Add to cart» feedback: a small copy of the item's picture flies along an arc from the
 * button's card to the cart icon in the header, then the icon bumps. Pure decoration:
 * the copy is aria-hidden, nothing waits for it, and it is skipped with reduced motion or
 * where the Web Animations API is missing (tests).
 *
 * The picture is the first meaningful <img> inside the nearest `[data-fly-source]` around
 * the button; without one a teal dot flies instead. The target is `[data-cart-target]`.
 *
 * @param {Element | null | undefined} fromEl the element that was clicked
 */
export function flyToCart(fromEl) {
  if (typeof window === 'undefined' || !fromEl) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const target = document.querySelector('[data-cart-target]');
  if (!target || typeof target.animate !== 'function') return;

  const picture = fromEl
    .closest('[data-fly-source]')
    ?.querySelector('img:not([aria-hidden="true"])');
  const from = (picture ?? fromEl).getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const size = picture ? 64 : 20;

  const ghost = document.createElement(picture ? 'img' : 'span');
  if (picture) {
    ghost.src = picture.currentSrc || picture.src;
    ghost.alt = '';
  }
  ghost.setAttribute('aria-hidden', 'true');
  ghost.className =
    'pointer-events-none fixed z-[60] rounded-full border-2 border-white bg-teal-700 object-cover shadow-lift';
  Object.assign(ghost.style, {
    top: `${from.top + from.height / 2 - size / 2}px`,
    left: `${from.left + from.width / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
  });
  document.body.appendChild(ghost);

  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const flight = ghost.animate(
    [
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90}px) scale(0.85)`, opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.25)`, opacity: 0.4 },
    ],
    { duration: 700, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' },
  );
  flight.onfinish = () => {
    ghost.remove();
    target.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
      { duration: 320, easing: 'ease-out' },
    );
  };
  flight.oncancel = () => ghost.remove();
}
