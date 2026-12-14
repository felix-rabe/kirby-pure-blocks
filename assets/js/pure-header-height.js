(() => {
/* Keep the header-height helper safe across AJAX page transitions. */
function mount(scope) {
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
    frame1 = scope.frame(() => {
      frame1 = null;
      updateHeaderHeight();
      frame2 = scope.frame(() => {
        frame2 = null;
        updateHeaderHeight();
      });
    });
  }

  scope.listen(window, 'load', scheduleHeaderHeightUpdate);
  scope.listen(window, 'resize', scheduleHeaderHeightUpdate);
  const header = document.getElementById('site-header');
  if (header && typeof ResizeObserver !== 'undefined') {
    observer = scope.observer(ResizeObserver, scheduleHeaderHeightUpdate);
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
  scope.cleanups.push(window[key]);
}

const registry = window.__pureModules ||= new Map();
let current;
const module = { init() {
  module.destroy();
  const scope = current = { disposed: false, cleanups: [],
    listen(target, type, callback, options) { target.addEventListener(type, callback, options); this.cleanups.push(() => target.removeEventListener(type, callback, options)); },
    observer(Type, callback, options) { const observer = new Type((...args) => { if (!this.disposed) callback(...args); }, options); this.cleanups.push(() => observer.disconnect()); return observer; },
    frame(callback) { return requestAnimationFrame((...args) => { if (!this.disposed) callback(...args); }); },
    timeout(callback, delay) { return setTimeout(() => { if (!this.disposed) callback(); }, delay); }
  };
  mount(scope);
}, destroy() { if (!current) return; current.disposed = true; for (const cleanup of current.cleanups.reverse()) { try { cleanup(); } catch (error) { console.error(error); } } current = null; } };
registry.set('header-height', module);
if (true || document.readyState !== 'loading') module.init();
else document.addEventListener('DOMContentLoaded', () => module.init(), { once: true });
})();
