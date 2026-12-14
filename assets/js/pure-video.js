(() => {
function mount(scope) {

  // --- Lazy-load self-hosted videos ---
  var lazyVideos = [].slice.call(document.querySelectorAll("video[data-src]"));

  if ("IntersectionObserver" in window) {
    var videoObserver = scope.observer(IntersectionObserver, function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var video = entry.target;

          Array.from(video.children).forEach(function (source) {
            if (source.tagName === "SOURCE" && source.dataset.src) {
              source.src = source.dataset.src;
            }
          });

          if (video.dataset.src) video.src = video.dataset.src;
          if (video.dataset.poster) video.poster = video.dataset.poster;

          video.load();
          video.classList.remove("lazy");
          videoObserver.unobserve(video);
        }
      });
    });

    lazyVideos.forEach(function (video) {
      videoObserver.observe(video);
    });
  } else {
    lazyVideos.forEach(function (video) {
      Array.from(video.children).forEach(function (source) {
        if (source.tagName === "SOURCE" && source.dataset.src) {
          source.src = source.dataset.src;
        }
      });

      if (video.dataset.src) video.src = video.dataset.src;
      if (video.dataset.poster) video.poster = video.dataset.poster;

      video.load();
      video.classList.remove("lazy");
    });
  }

  // --- Hide pseudo-thumbhash when self-hosted video loads ---
  document.querySelectorAll("video[data-src]").forEach(function (video) {
    scope.listen(video, "loadeddata", function () {
      const figure = video.closest("figure");

      if (figure) {
        const thumbhash = figure.querySelector(".pseudo-thumbhash");

        if (thumbhash) {
          thumbhash.remove();
        }
      }
    });
  });

  // --- External videos: button-only click ---
  document.querySelectorAll(".pure-video__consent-button").forEach(function (btn) {
    scope.listen(btn, "click", function (e) {
      e.stopPropagation();

      var iframeSrc = btn.dataset.src;

      if (!iframeSrc) return;

      var iframe = document.createElement("iframe");

      iframe.src = iframeSrc;
      iframe.frameBorder = 0;
      iframe.allow = "autoplay; encrypted-media; picture-in-picture";
      iframe.allowFullscreen = true;
      iframe.style.position = "absolute";
      iframe.style.top = 0;
      iframe.style.left = 0;
      iframe.style.width = "100%";
      iframe.style.height = "100%";

      // Hide pseudo-thumbhash on click (external video)
      const figure = btn.closest("figure");

      if (figure) {
        const thumbhash = figure.querySelector(".pseudo-thumbhash");

        if (thumbhash) {
          thumbhash.remove();
        }
      }

      btn.closest(".pure-video__wrapper").replaceChild(
        iframe,
        btn.closest(".pure-video__consent")
      );
    });
  });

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
registry.set('video', module);
if (false || document.readyState !== 'loading') module.init();
else document.addEventListener('DOMContentLoaded', () => module.init(), { once: true });
})();
