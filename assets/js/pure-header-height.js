/* Keep the header-height helper safe across AJAX page transitions. */
(() => {
  const key = '__pureHeaderHeightCleanup';
  if (typeof window[key] === 'function') window[key]();

  let observer = null;
  let disposed = false;
  let frame1 = null;
  let frame2 = null;

  function updateHeaderHeight() {
    if (disposed) return;
    const header = document.getElementById('site-header');
    const root = document.documentElement;
    if (!header) {
      root.style.setProperty('--header-height', '0px');
      return;
    }
    const style = getComputedStyle(header);
    const isVisible = style.display !== 'none' && style.visibility !== 'hidden';
    const height = isVisible ? Math.ceil(header.getBoundingClientRect().height) : 0;
    root.style.setProperty('--header-height', `${height}px`);
  }

  function scheduleHeaderHeightUpdate() {
    if (disposed) return;
    if (frame1 !== null) cancelAnimationFrame(frame1);
    if (frame2 !== null) cancelAnimationFrame(frame2);
    frame1 = requestAnimationFrame(() => {
      frame1 = null;
      updateHeaderHeight();
      frame2 = requestAnimationFrame(() => {
        frame2 = null;
        updateHeaderHeight();
      });
    });
  }

  window.addEventListener('load', scheduleHeaderHeightUpdate);
  window.addEventListener('resize', scheduleHeaderHeightUpdate);
  const header = document.getElementById('site-header');
  if (header && typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(scheduleHeaderHeightUpdate);
    observer.observe(header);
  }
  if (document.fonts) document.fonts.ready.then(scheduleHeaderHeightUpdate);
  scheduleHeaderHeightUpdate();

  window[key] = () => {
    disposed = true;
    window.removeEventListener('load', scheduleHeaderHeightUpdate);
    window.removeEventListener('resize', scheduleHeaderHeightUpdate);
    if (observer) observer.disconnect();
    if (frame1 !== null) cancelAnimationFrame(frame1);
    if (frame2 !== null) cancelAnimationFrame(frame2);
  };
})();
