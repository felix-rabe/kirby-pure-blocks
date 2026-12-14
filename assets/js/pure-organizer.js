(() => {
function mount(scope) {
    const DESKTOP_MIN = 992;

    const parseNumber = (value, fallback = 0) => {
        const number = Number.parseFloat(value);
        return Number.isFinite(number) ? number : fallback;
    };

    const visibleItems = (grid) => Array.from(
        grid.querySelectorAll('.pure-organizer-item')
    ).filter(item => item.style.display !== 'none' && !item.hidden);

    const resetItem = (item) => {
        item.style.position = '';
        item.style.left = '';
        item.style.top = '';
        item.style.width = '';
    };

    const itemSpan = (item) => {
        const span = Number.parseInt(item.dataset.span || '12', 10);
        return Math.max(1, Math.min(12, Number.isFinite(span) ? span : 12));
    };

    const minMaxWidth = (span, naturalWidth) => {
        // Default Pure size scale. Projects can override each step through CSS:
        // --organizer-minmax-1-min / --organizer-minmax-1-max … 12.
        const root = document.documentElement;
        const styles = getComputedStyle(root);
        const defaultMins = [60, 170, 280, 410, 520, 630, 740, 850, 960, 1070, 1180, 1290];
        const defaultMaxs = [140, 250, 360, 490, 600, 710, 820, 930, 1040, 1150, 1260, 1370];
        const defaultMin = defaultMins[span - 1];
        const defaultMax = defaultMaxs[span - 1];
        const customMin = parseNumber(styles.getPropertyValue(`--organizer-minmax-${span}-min`), defaultMin);
        const customMax = parseNumber(styles.getPropertyValue(`--organizer-minmax-${span}-max`), defaultMax);
        const min = Math.min(customMin, customMax);
        const max = Math.max(customMin, customMax);
        return Math.max(min, Math.min(max, naturalWidth));
    };

    const fluidMinMaxWidth = (span, naturalWidth, containerWidth, gutterX) => {
        // Min–Max defines the preferred size class. From that preferred width
        // we derive a column count, then distribute the available container
        // width evenly across those columns. This keeps the Organizer fluid
        // and avoids unused space at the right edge.
        const preferredWidth = minMaxWidth(span, naturalWidth);
        // Min–Max is a sizing preference, not a hard packing constraint.
        // Allow items to compress by up to 25% when that lets another
        // column fit; the resulting columns are then stretched evenly
        // across the full Organizer width.
        const packingWidth = preferredWidth * 0.90;
        const columns = Math.max(1, Math.floor(
            (containerWidth + gutterX) / Math.max(1, packingWidth + gutterX)
        ));
        return (containerWidth - (gutterX * Math.max(0, columns - 1))) / columns;
    };

    const itemWidth = (span, scale, columnWidth, gutterX, containerWidth, widthMode) => {
        const natural = (columnWidth * span) + (gutterX * Math.max(0, span - 1));
        const baseWidth = widthMode === 'minmax'
            ? fluidMinMaxWidth(span, natural, containerWidth, gutterX)
            : natural;
        const width = baseWidth * scale;
        return Math.min(containerWidth, Math.max(0, width));
    };

    const measureHeight = (item, width) => {
        item.style.position = 'absolute';
        item.style.width = `${width}px`;
        item.style.left = '0';
        item.style.top = '0';
        return item.getBoundingClientRect().height;
    };

    const layoutGrid = (grid, items, options) => {
        const { containerWidth, columnWidth, gutterX, gutterY, scale, widthMode } = options;
        let x = 0;
        let y = 0;
        let rowHeight = 0;

        items.forEach(item => {
            const width = itemWidth(itemSpan(item), scale, columnWidth, gutterX, containerWidth, item.dataset.widthMode || widthMode);
            const height = measureHeight(item, width);

            if (x > 0 && x + width > containerWidth + 0.5) {
                x = 0;
                y += rowHeight + gutterY;
                rowHeight = 0;
            }

            item.style.left = `${x}px`;
            item.style.top = `${y}px`;

            x += width + gutterX;
            rowHeight = Math.max(rowHeight, height);
        });

        grid.style.height = items.length ? `${y + rowHeight}px` : '0px';
    };

    const layoutMasonry = (grid, items, options) => {
        const { containerWidth, columnWidth, gutterX, gutterY, scale, widthMode } = options;
        const placed = [];
        const epsilon = 0.5;

        const overlapsHorizontally = (x, width, rect) => {
            return (x < rect.x + rect.width + gutterX - epsilon)
                && (x + width + gutterX > rect.x + epsilon);
        };

        const candidatePositions = (width) => {
            const candidates = [0];

            placed.forEach(rect => {
                // Directly to the right of an existing item.
                candidates.push(rect.x + rect.width + gutterX);

                // Directly to the left of an existing item. This also lets
                // smaller items slide into gaps instead of snapping to a grid.
                candidates.push(rect.x - width - gutterX);
            });

            return Array.from(new Set(
                candidates
                    .filter(x => x >= -epsilon && x + width <= containerWidth + epsilon)
                    .map(x => Math.max(0, Math.min(containerWidth - width, x)))
                    .map(x => Math.round(x * 1000) / 1000)
            )).sort((a, b) => a - b);
        };

        items.forEach(item => {
            const width = itemWidth(itemSpan(item), scale, columnWidth, gutterX, containerWidth, item.dataset.widthMode || widthMode);
            const height = measureHeight(item, width);
            const candidates = candidatePositions(width);

            let bestX = 0;
            let bestY = Infinity;

            candidates.forEach(x => {
                let y = 0;

                placed.forEach(rect => {
                    if (overlapsHorizontally(x, width, rect)) {
                        y = Math.max(y, rect.y + rect.height + gutterY);
                    }
                });

                // Prefer the highest available position; for equal heights,
                // keep the natural left-to-right reading order.
                if (y < bestY - epsilon || (Math.abs(y - bestY) <= epsilon && x < bestX)) {
                    bestX = x;
                    bestY = y;
                }
            });

            const x = Number.isFinite(bestX) ? bestX : 0;
            const y = Number.isFinite(bestY) ? bestY : 0;

            item.style.left = `${x}px`;
            item.style.top = `${y}px`;

            placed.push({ x, y, width, height });
        });

        const height = placed.reduce(
            (max, rect) => Math.max(max, rect.y + rect.height),
            0
        );

        grid.style.height = `${Math.max(0, height)}px`;
    };

    const layout = (grid) => {
        if (scope.disposed) return;
        if (!grid) return;

        const items = visibleItems(grid);
        const styles = getComputedStyle(grid);
        const gutterX = parseNumber(styles.columnGap || styles.gap, 0);
        const gutterY = parseNumber(styles.rowGap || styles.gap, 0);
        const scale = parseNumber(grid.style.getPropertyValue('--scale'), 1) || 1;

        const requestedWidthMode = grid.dataset.widthMode || 'span';

        if (window.innerWidth < DESKTOP_MIN) {
            grid.style.height = '';
            items.forEach(resetItem);
            grid.classList.add('is-layout-ready');
            return;
        }

        const containerWidth = grid.clientWidth;
        if (!containerWidth) return;

        const columnWidth = (containerWidth - (11 * gutterX)) / 12;
        const widthMode = requestedWidthMode === 'minmax' ? 'minmax' : 'span';
        const options = { containerWidth, columnWidth, gutterX, gutterY, scale, widthMode };

        if (grid.dataset.layout === 'masonry') {
            layoutMasonry(grid, items, options);
        } else {
            layoutGrid(grid, items, options);
        }

        grid.classList.add('is-layout-ready');
    };

    const scheduleLayout = (grid) => {
        cancelAnimationFrame(grid._pureOrganizerFrame);
        grid._pureOrganizerFrame = scope.frame(() => layout(grid));
    };

    const bindMediaRelayout = (grid) => {
        grid.querySelectorAll('img').forEach(img => {
            scope.listen(img, 'load', () => scheduleLayout(grid));
            scope.listen(img, 'error', () => scheduleLayout(grid));

            if (img.complete && typeof img.decode === 'function') {
                img.decode().catch(() => undefined).then(() => scheduleLayout(grid));
            }
        });

        grid.querySelectorAll('video').forEach(video => {
            ['loadedmetadata', 'loadeddata', 'canplay', 'error'].forEach(eventName => {
                scope.listen(video, eventName, () => scheduleLayout(grid));
            });
        });

        grid.querySelectorAll('iframe').forEach(iframe => {
            scope.listen(iframe, 'load', () => scheduleLayout(grid));
        });
    };

    const waitForInitialVideoGeometry = (grid) => {
        const itemsInInitialViewport = visibleItems(grid).filter(item => {
            const rect = item.getBoundingClientRect();
            return rect.top < window.innerHeight && rect.bottom > 0;
        });

        const videos = itemsInInitialViewport.flatMap(item =>
            Array.from(item.querySelectorAll('video'))
        );

        const pendingVideos = videos.filter(video =>
            !(video.readyState >= 1 && video.videoWidth > 0 && video.videoHeight > 0)
        );

        if (!pendingVideos.length) {
            return Promise.resolve();
        }

        const waitForVideo = (video) => new Promise(resolve => {
            let settled = false;

            const finish = () => {
                if (settled) return;
                settled = true;
                video.removeEventListener('loadedmetadata', finish);
                video.removeEventListener('error', finish);
                resolve();
            };

            scope.listen(video, 'loadedmetadata', finish, { once: true });
            scope.listen(video, 'error', finish, { once: true });

            if (video.readyState >= 1) finish();
        });

        return Promise.race([
            Promise.all(pendingVideos.map(waitForVideo)),
            // Never hold the page indefinitely if a video cannot provide
            // metadata (offline source, stalled request, unsupported file).
            new Promise(resolve => scope.timeout(resolve, 1500)),
        ]).then(() => new Promise(resolve => {
            // Media events schedule organizer relayouts via requestAnimationFrame.
            // Let those finish, then commit one final synchronous geometry pass.
            scope.frame(() => {
                scope.frame(() => {
                    layout(grid);
                    resolve();
                });
            });
        }));
    };

    const initGrid = (grid, index) => {
        if (grid.dataset.pureOrganizerReady === 'true') return Promise.resolve();
        grid.dataset.pureOrganizerReady = 'true';

        const gridScope = grid.closest('.thumbnail-scope') || grid.parentElement || document;
        const organizerId = grid.dataset.organizerId || grid.dataset.gridId || String(index);
        const scaleInput = gridScope.querySelector(
            `.pure-organizer-scale[data-organizer-scale-for="${CSS.escape(organizerId)}"]`
        );

        if (scaleInput) {
            const storageKey = `organizerScale-${organizerId}`;
            const savedScale = sessionStorage.getItem(storageKey);

            if (savedScale !== null) scaleInput.value = savedScale;

            const updateScale = () => {
                grid.style.setProperty('--scale', scaleInput.value);
                sessionStorage.setItem(storageKey, scaleInput.value);
                scheduleLayout(grid);
            };

            scope.listen(scaleInput, 'input', updateScale);
            updateScale();
        } else {
            grid.style.setProperty('--scale', '1');
        }

        const observer = scope.observer(ResizeObserver, () => scheduleLayout(grid));
        observer.observe(grid);
        visibleItems(grid).forEach(item => observer.observe(item));

        bindMediaRelayout(grid);

        // The first layout must be synchronous. Pure's on-scroll observer is
        // also initialized on DOMContentLoaded and its IntersectionObserver
        // callbacks run asynchronously. Finishing the organizer geometry here
        // ensures those callbacks see the final visual positions instead of
        // the pre-layout document flow.
        layout(grid);

        // Do not block Pure's reveal system while videos are waiting for
        // metadata. This is especially noticeable when the browser restores a
        // scroll position on reload: visible organizer items would otherwise
        // remain hidden for up to 1500 ms. Keep the media geometry refinement
        // running in the background; its own final layout pass still updates
        // the organizer as soon as metadata is available.
        waitForInitialVideoGeometry(grid).catch(() => undefined);

        // Give the browser two frames to restore its saved scroll position,
        // then commit the current organizer geometry before signalling that
        // the initial layout is ready. This keeps items above the restored
        // viewport hidden until the user actually scrolls back to them.
        return new Promise(resolve => {
            scope.frame(() => {
                scope.frame(() => {
                    layout(grid);
                    resolve();
                });
            });
        });
    };

    const initAccordions = () => {
        document.querySelectorAll('.pure-organizer-item-list-item.has-content').forEach(item => {
            const header = item.querySelector('.pure-organizer-item-list-item-header');
            if (!header) return;

            scope.listen(header, 'click', e => {
                if (header.querySelector('a') && e.target.closest('a')) e.preventDefault();
                item.classList.toggle('is-open');
            });

            scope.listen(header, 'keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    item.classList.toggle('is-open');
                }
            });
        });
    };

    let resolveInitialReady;

    const initialReady = new Promise(resolve => {
        resolveInitialReady = resolve;
    });

    window.PureOrganizer = {
        layout,
        relayout: scheduleLayout,
        initialReady,
    };

    // Initialize immediately. This script is injected after the page markup, so
    // organizer elements already exist here. Waiting for DOMContentLoaded lets
    // Unlazy initialize while organizer items still have their pre-layout
    // positions, which can make off-screen images appear viewport-adjacent.
    initAccordions();
function initFilter(root) {

  const cfg = JSON.parse(root.dataset.filterConfig);
  const filterScope = root.closest('.' + cfg.scopeClass) || document;
  const gridElements = Array.from(filterScope.querySelectorAll('.pure-organizer'));
  if (!gridElements.length) return;

  const items = gridElements.flatMap(gridElement =>
    Array.from(gridElement.querySelectorAll(cfg.itemSelector))
  );
  const allButton = root.querySelector('.filter-btn-all');
  const emptyMessage = filterScope.querySelector('.pure-organizer-filter-empty');

  let activeFilters = { tag: [], group: [], year: [] };

  function applyFilter() {
    const shown = items.filter(item => {
      if (activeFilters.tag.length === 0 && activeFilters.group.length === 0 && activeFilters.year.length === 0) return true;

      const itemTags = (item.getAttribute('data-tags') || '')
        .split(',')
        .map(t => t.trim().toLowerCase())
        .filter(Boolean);

      const itemGroups = (item.getAttribute('data-groups') || '')
        .split(',')
        .map(g => g.trim().toLowerCase())
        .filter(Boolean);

      const itemYear = (item.getAttribute('data-year') || '').trim();

      const matchesTag = activeFilters.tag.length === 0 ||
        activeFilters.tag.some(f =>
          item.classList.contains('tag-' + f) ||
          itemTags.includes(f.replace(/-/g, ' '))
        );

      const matchesGroup = activeFilters.group.length === 0 ||
        activeFilters.group.some(f =>
          item.classList.contains('group-' + f) ||
          itemGroups.includes(f.replace(/-/g, ' '))
        );

      const matchesYear = activeFilters.year.length === 0 ||
        activeFilters.year.some(f =>
          item.classList.contains('year-' + f) ||
          itemYear === f
        );

      return matchesTag && matchesGroup && matchesYear;
    });

    const hasActiveFilter =
      activeFilters.tag.length > 0 || activeFilters.group.length > 0 || activeFilters.year.length > 0;

    const reveal = [];

    if (emptyMessage) {
      const showEmpty = hasActiveFilter && shown.length === 0;
      if (showEmpty && emptyMessage.hidden) {
        emptyMessage.hidden = false;
        const effect = root.getAttribute('data-on-scroll-transition');
        if (effect) {
          emptyMessage.setAttribute('data-on-scroll-transition', effect);
          reveal.push(emptyMessage);
        }
      } else if (!showEmpty) {
        emptyMessage.hidden = true;
        emptyMessage.classList.remove('visible');
        emptyMessage.removeAttribute('data-on-scroll-transition');
      }
    }

    const shownSet = new Set(shown);
    items.forEach(item => {
      item.style.display = shownSet.has(item) ? '' : 'none';
    });

    if (window.PureOrganizer) {
      gridElements.forEach(gridElement => window.PureOrganizer.layout(gridElement));
    }

    if (window.updateFirstVisibleClass) {
      window.updateFirstVisibleClass();
    }

    reveal.push(...shown);
    if (window.replayOnScrollTransitions) {
      window.replayOnScrollTransitions(reveal);
    } else {
      // No global transition script (or an older Core): show immediately.
      reveal.forEach(el => el.classList.add('visible'));
    }
  }

  scope.listen(root, 'click', e => {
    const btn = e.target.closest('.filter-btn[data-type]');
    if (!btn) return;

    const type = btn.dataset.type;
    const val = btn.dataset.value;

    if (type === 'all') {
      activeFilters.tag = [];
      activeFilters.group = [];
      activeFilters.year = [];
    } else {
      const idx = activeFilters[type].indexOf(val);

      if (idx > -1) {
        activeFilters[type].splice(idx, 1);
      } else {
        if (!cfg.multi) activeFilters[type] = [];
        activeFilters[type].push(val);
      }
    }

    if (allButton) {
      allButton.classList.toggle(
        'active',
        activeFilters.tag.length === 0 && activeFilters.group.length === 0 && activeFilters.year.length === 0
      );
    }

    root.querySelectorAll('.filter-btn[data-type]').forEach(b => {
      if (b.dataset.type !== 'all') {
        b.classList.toggle('active', activeFilters[b.dataset.type].includes(b.dataset.value));
      }
    });

    applyFilter();
  });
}

    document.querySelectorAll('[data-filter-buttons]').forEach(initFilter);

    const grids = Array.from(
        document.querySelectorAll('.pure-organizer[data-layout]')
    );

    Promise.all(grids.map(initGrid))
        .catch(() => undefined)
        .then(() => resolveInitialReady());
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
registry.set('organizer', module);
if (true || document.readyState !== 'loading') module.init();
else document.addEventListener('DOMContentLoaded', () => module.init(), { once: true });
})();
