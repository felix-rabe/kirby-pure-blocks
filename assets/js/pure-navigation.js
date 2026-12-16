(() => {
// Pure Navigation
let outgoingHidden = [];
let incomingHidden = [];
const navigationParents = (page = Pure.getPageContext?.()) => [...new Set([...(page || { queryAll: selector => document.querySelectorAll(selector) }).queryAll(".pure-navigation--hide-on-scroll")].map(n => n.closest("header") || n))];
document.addEventListener("pure:beforeNavigate", () => {
  outgoingHidden = [];
  incomingHidden = [];
});
document.addEventListener("pure:beforeSwap", () => {
  outgoingHidden = navigationParents().map(parent => parent.classList.contains("is-hidden"));
});
document.addEventListener("pure:afterSwap", () => {
  incomingHidden = outgoingHidden;
  outgoingHidden = [];
});
function mount(scope, page) {
  function initPureNavigation() {
    const navigations = page.queryAll(".pure-navigation");

    if (!navigations.length) return;

    const parents = navigationParents(page);
    const hidden = incomingHidden;
    incomingHidden = [];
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

      let pendingReveal = hidden[parents.indexOf(parent)] === true;
      if (pendingReveal) {
        parent.classList.add("is-hidden");
        scope.listen(document, "pure:afterNavigate", () => {
          scope.frame(() => scope.frame(() => {
            pendingReveal = false;
            lastScrollY = window.scrollY;
            parent.classList.remove("is-hidden");
          }));
        }, { once: true });
      }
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
        if (pendingReveal) { ticking = false; return; }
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

let current;
const module = { init(page = Pure.getPageContext?.() || { query: selector => document.querySelector(selector), queryAll: selector => [...document.querySelectorAll(selector)] }) {
  module.destroy();
  const scope = current = { disposed: false, cleanups: [],
    listen(target, type, callback, options) { target.addEventListener(type, callback, options); this.cleanups.push(() => target.removeEventListener(type, callback, options)); },
    observer(Type, callback, options) { const observer = new Type((...args) => { if (!this.disposed) callback(...args); }, options); this.cleanups.push(() => observer.disconnect()); return observer; },
    frame(callback) { return requestAnimationFrame((...args) => { if (!this.disposed) callback(...args); }); },
    timeout(callback, delay) { return setTimeout(() => { if (!this.disposed) callback(); }, delay); }
  };
  mount(scope, page);
}, destroy() { if (!current) return; current.disposed = true; for (const cleanup of current.cleanups.reverse()) { try { cleanup(); } catch (error) { console.error(error); } } current = null; } };
Pure.register('navigation', module);
})();
