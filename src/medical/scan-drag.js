// The picture and its rail operate the same accessible range. Capture the
// pointer so the scan keeps moving even if a finger leaves the thumbnail.
export function bindScanDrag(surface, input, rail = null) {
  let drag;

  function update(x) {
    const ratio = Math.max(0, Math.min(1, (x - drag.left) / drag.width));
    const previous = input.value;
    input.valueAsNumber = Math.round((drag.rtl ? 1 - ratio : ratio) * Number(input.max));
    if (input.value !== previous) input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  surface.addEventListener('pointerdown', (event) => {
    if (drag || !event.isPrimary || event.button !== 0) return;
    const { left, width } = (rail || surface).getBoundingClientRect();
    if (!width) return;
    surface.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY, left, width,
      rtl: input.closest('[dir]')?.dir === 'rtl',
      start: input.value,
      active: event.pointerType === 'mouse' || rail?.contains(event.target),
    };
    if (event.pointerType === 'mouse') input.focus({ preventScroll: true });
    if (drag.active) update(event.clientX);
  });

  surface.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return;
    // On the image, wait for horizontal intent. A vertical swipe should
    // scroll the page without changing the selected frame.
    if (!drag.active) {
      const dx = Math.abs(event.clientX - drag.x);
      if (dx < 5 || dx < Math.abs(event.clientY - drag.y)) return;
      drag.active = true;
    }
    update(event.clientX);
  });

  surface.addEventListener('pointerup', (event) => {
    if (event.pointerId !== drag?.id) return;
    if (drag.active || Math.abs(event.clientY - drag.y) < 5) update(event.clientX);
    if (input.value !== drag.start) input.dispatchEvent(new Event('change', { bubbles: true }));
    drag = null;
  });
  function cancel(event) {
    if (event.pointerId === drag?.id) drag = null;
  }
  surface.addEventListener('pointercancel', cancel);
  surface.addEventListener('lostpointercapture', cancel);
}
