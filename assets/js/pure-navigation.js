(() => {
// Pure Navigation
function mount(scope) {
  function initPureNavigation() {
    const navigations = document.querySelectorAll(".pure-navigation");

    if (!navigations.length) return;

    navigations.forEach((navigation) => {
      const parent = navigation.closest("header") || navigation;
      const toggle = navigation.querySelector(".pure-navigation__toggle");

      const isMobile =
        navigation.classList.contains("pure-navigation--mobile");

      const isSticky =
        navigation.classList.contains("pure-navigation--sticky");

      const hideOnScroll =
        navigation.classList.contains("pure-navigation--hide-on-scroll");


      /*
       * Sticky / parent behavior
       */

      if (isSticky) {
        parent.classList.add("pure-navigation-parent--sticky");
      }

      if (hideOnScroll) {
        parent.classList.add("pure-navigation-parent--hide-on-scroll");
      }


      /*
       * Mobile menu
       */

      const closeMenu = () => {
        navigation.classList.remove("pure-navigation--open");

        if (toggle) {
          toggle.setAttribute("aria-expanded", "false");
          toggle.setAttribute("aria-label", "Open menu");
        }

        document.documentElement.classList.remove(
          "has-open-navigation"
        );

        parent.classList.remove("has-open-navigation");
      };

      const openMenu = () => {
        navigation.classList.add("pure-navigation--open");

        if (toggle) {
          toggle.setAttribute("aria-expanded", "true");
          toggle.setAttribute("aria-label", "Close menu");
        }

        document.documentElement.classList.add(
          "has-open-navigation"
        );

        parent.classList.add("has-open-navigation");

        // Never hide the header while the mobile menu is open
        parent.classList.remove("is-hidden");
      };

      if (isMobile && toggle) {
        scope.listen(toggle, "click", () => {
          if (
            navigation.classList.contains(
              "pure-navigation--open"
            )
          ) {
            closeMenu();
          } else {
            openMenu();
          }
        });

        navigation
          .querySelectorAll(".pure-navigation__menu a")
          .forEach((link) => {
            scope.listen(link, "click", closeMenu);
          });

        scope.listen(window, "resize", () => {
          if (window.innerWidth >= 992) {
            closeMenu();
          }
        });

        scope.listen(document, "keydown", (event) => {
          if (
            event.key === "Escape" &&
            navigation.classList.contains(
              "pure-navigation--open"
            )
          ) {
            closeMenu();
          }
        });
      }


      /*
       * Hide on scroll
       */

      if (!hideOnScroll) return;

      let lastScrollY = window.scrollY;
      let ticking = false;
      let ignoreAnchorScroll = false;
      let anchorScrollEndTimer = null;

      function isSamePageAnchor(link) {
        if (!link || !link.href) return false;

        const url = new URL(
          link.href,
          window.location.href
        );

        return (
          url.origin === window.location.origin &&
          url.pathname === window.location.pathname &&
          url.search === window.location.search &&
          url.hash.length > 1
        );
      }

      scope.listen(document, "click", (event) => {
        const link = event.target.closest("a[href]");

        if (!isSamePageAnchor(link)) return;

        ignoreAnchorScroll = true;

        if (anchorScrollEndTimer) {
          window.clearTimeout(anchorScrollEndTimer);
        }
      });

      const updateNavigation = () => {
        const currentScrollY = window.scrollY;
        const difference =
          currentScrollY - lastScrollY;

        const mobileMenuIsOpen =
          navigation.classList.contains(
            "pure-navigation--open"
          );

        if (mobileMenuIsOpen) {
          parent.classList.remove("is-hidden");
        } else if (!ignoreAnchorScroll) {
          if (currentScrollY <= 80) {
            parent.classList.remove("is-hidden");
          } else if (difference > 8) {
            parent.classList.add("is-hidden");
          } else if (difference < -8) {
            parent.classList.remove("is-hidden");
          }
        }

        lastScrollY = currentScrollY;
        ticking = false;
      };

      scope.listen(window, 
        "scroll",
        () => {
          if (ignoreAnchorScroll) {
            if (anchorScrollEndTimer) {
              window.clearTimeout(
                anchorScrollEndTimer
              );
            }

            anchorScrollEndTimer =
              scope.timeout(() => {
                ignoreAnchorScroll = false;
                lastScrollY = window.scrollY;
              }, 150);
          }

          if (!ticking) {
            scope.frame(
              updateNavigation
            );

            ticking = true;
          }
        },
        { passive: true }
      );
    });
  }


  initPureNavigation();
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
registry.set('navigation', module);
if (false || document.readyState !== 'loading') module.init();
else document.addEventListener('DOMContentLoaded', () => module.init(), { once: true });
})();
