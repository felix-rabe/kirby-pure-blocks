/* Initialize Unlazy only for images carrying deferred image sources. */
(function () {
  function init() {
    if (window.UnLazy && typeof window.UnLazy.lazyLoad === 'function') {
      window.UnLazy.lazyLoad('img[loading="lazy"][data-src], img[loading="lazy"][data-srcset]');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
