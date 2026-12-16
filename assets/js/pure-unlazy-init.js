(() => {
function mount(scope, page) {
  const cleanup = window.UnLazy?.lazyLoad?.(page.queryAll('img[loading="lazy"][data-src], img[loading="lazy"][data-srcset]'));
  scope.cleanups.push(() => cleanup?.());
}

Pure.registerPage('unlazy-init', () => {
let current;
const module = { init(page) {
  module.destroy();
  const scope = current = { disposed: false, cleanups: [],
    listen(target, type, callback, options) { target.addEventListener(type, callback, options); this.cleanups.push(() => target.removeEventListener(type, callback, options)); },
    observer(Type, callback, options) { const observer = new Type((...args) => { if (!this.disposed) callback(...args); }, options); this.cleanups.push(() => observer.disconnect()); return observer; },
    frame(callback) { return requestAnimationFrame((...args) => { if (!this.disposed) callback(...args); }); },
    timeout(callback, delay) { return setTimeout(() => { if (!this.disposed) callback(); }, delay); }
  };
  mount(scope, page);
}, destroy() { if (!current) return; current.disposed = true; for (const cleanup of current.cleanups.reverse()) { try { cleanup(); } catch (error) { console.error(error); } } current = null; } };
return module;
});
})();
