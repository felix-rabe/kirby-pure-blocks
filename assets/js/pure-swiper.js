(() => {
function mount(scope, page) {
    const swiperContainers = page.queryAll('.pure-swiper .swiper');

    swiperContainers.forEach(container => {
        // Retrieve settings from data attributes
        const effect = container.dataset.effect || 'slide';
        // ---- NEW: hide main overflow-x if effect is "cards" ----
        if (effect === 'cards') {
            const mainEl = page.query('main');
            if (mainEl) mainEl.style.overflowX = 'hidden';
        }
        const loop = effect !== 'cards' && container.dataset.loop === 'true';
        const rewind = container.dataset.rewind === 'true';
        const draggable = container.dataset.draggable === 'true';
        const slidesPerView = parseFloat(container.dataset.slidesPerView) || 1;
        const enablePagination = container.dataset.pagination === 'true';
        const paginationPlacement = container.dataset.paginationPlacement || 'inside';
        const enableNavigation = container.dataset.navigation === 'true';
        const enableScrollbar = container.dataset.scrollbar === 'true';
        const enableAutoplay = container.dataset.autoplay === 'true';
        const autoplayDelay = parseInt(container.dataset.autoplayDelay, 10);
        const finalAutoplayDelay = isNaN(autoplayDelay) ? 3000 : autoplayDelay;
        const autoplayDisableOnInteraction = container.dataset.autoplayDisableOnInteraction === 'true';
        const autoplayPauseOnMouseEnter = container.dataset.autoplayPauseOnMouseEnter === 'true';
        const parsedSpeed = parseInt(container.dataset.speed, 10);
        const speed = Number.isFinite(parsedSpeed) && parsedSpeed >= 0
            ? Math.max(1, parsedSpeed)
            : 1000;
        const enableAutoHeight = container.dataset.autoHeight === 'true';
        const swiperId = `#${container.id}`;
        const enableMousewheel = container.dataset.enableMousewheel === 'true';

        // Managed images are invisible to Unlazy. Activate real sources
        // in place, keeping a separate placeholder until load.
        const loadImage = img => {
            if (!img.dataset.swiperSrc || img.dataset.swiperRequested) return;
            img.dataset.swiperRequested = 'true';
            const frame = img.closest('figure');
            const placeholder = img.cloneNode(false);
            for (const attr of Array.from(placeholder.attributes)) {
                if (attr.name.startsWith('data-') || ['id', 'srcset', 'sizes'].includes(attr.name)) {
                    placeholder.removeAttribute(attr.name);
                }
            }
            placeholder.classList.add('pure-swiper-image-placeholder');
            placeholder.alt = '';
            placeholder.setAttribute('aria-hidden', 'true');
            frame.appendChild(placeholder);
            img.style.visibility = 'hidden';
            const ready = () => {
                img.style.visibility = '';
                placeholder.remove();
            };
            scope.listen(img, 'load', ready, { once: true });
            scope.listen(img, 'error', () => {
                img.removeEventListener('load', ready);
                // Keep the placeholder if the real image fails.
            }, { once: true });
            img.loading = 'eager';
            img.closest('picture')?.querySelectorAll('source[data-swiper-srcset]').forEach(source => {
                source.srcset = source.dataset.swiperSrcset;
            });
            if (img.dataset.swiperSrcset) img.srcset = img.dataset.swiperSrcset;
            img.src = img.dataset.swiperSrc;
        };
        let mediaReady = !window.IntersectionObserver;
        const syncImages = swiper => {
            if (!mediaReady) return;
            const slides = Array.from(swiper.slides || []);
            if (!slides.length) return;
            const count = Math.max(1, Math.ceil(Number(swiper.params.slidesPerView) || 1));
            const active = swiper.activeIndex || 0;
            const visible = new Set([active]);
            if (swiper.params.effect === 'slide' || swiper.params.effect === 'coverflow') {
                for (let i = 1; i < count; i++) visible.add(active + i);
                for (const index of swiper.visibleSlidesIndexes || []) visible.add(index);
            }
            const wanted = new Set(visible);
            visible.forEach(index => { wanted.add(index - 1); wanted.add(index + 1); });
            const wrap = swiper.params.loop || swiper.params.rewind;
            wanted.forEach(index => {
                const slide = slides[wrap ? (index % slides.length + slides.length) % slides.length : index];
                if (!slide) return;
                slide.querySelectorAll('img[data-swiper-src]').forEach(loadImage);
                slide.querySelectorAll('img[data-swiper-poster-src]').forEach(poster => {
                    if (!poster.hasAttribute('src')) poster.src = poster.dataset.swiperPosterSrc;
                });
            });
        };

        // Swiper owns these sources; Pure Video's observer never sees them.
        const videos = Array.from(container.querySelectorAll('video[data-managed-src]'));
        videos.forEach(video => {
            const wrapper = video.parentElement;
            const poster = wrapper.querySelector('.pure-swiper-video-poster');
            const placeholder = wrapper.querySelector('.pseudo-thumbhash');
            const posterReady = () => {
                if (placeholder && poster.naturalWidth > 0) placeholder.remove();
            };
            if (poster) {
                scope.listen(poster, 'load', posterReady);
                if (poster.complete && poster.naturalWidth > 0) posterReady();
            }
            scope.listen(video, 'playing', () => {
                if (video.hasAttribute('src') && !video.paused) {
                    wrapper.classList.add('pure-swiper-video-playing');
                }
            });
        });

        const stopVideo = video => {
            video.parentElement.classList.remove('pure-swiper-video-playing');
            video.pause();
            if (video.hasAttribute('src')) {
                video.removeAttribute('src');
                video.preload = 'none';
                video.load();
            }
        };
        const syncVideos = swiper => {
            if (!mediaReady) return;
            const slides = Array.from(swiper.slides || []);
            const activeIndex = swiper.activeIndex || 0;
            const visible = new Set([slides[activeIndex]]);
            if (['slide', 'coverflow'].includes(swiper.params.effect)) {
                const count = Math.max(1, Math.ceil(Number(swiper.params.slidesPerView) || 1));
                for (let i = 1; i < count; i++) visible.add(slides[activeIndex + i]);
                for (const index of swiper.visibleSlidesIndexes || []) visible.add(slides[index]);
            }
            visible.delete(undefined);
            const isVisible = video => visible.has(video.closest('.swiper-slide'));
            const current = Array.from(container.querySelectorAll('video[data-managed-src]'));
            current.forEach(video => {
                if (!isVisible(video) && video.hasAttribute('src')) stopVideo(video);
            });
            current.filter(isVisible).forEach(video => {
                const poster = video.parentElement.querySelector('.pure-swiper-video-poster');
                if (poster && !poster.hasAttribute('src') && poster.dataset.swiperPosterSrc) {
                    poster.src = poster.dataset.swiperPosterSrc;
                }
                if (!video.hasAttribute('src')) {
                    video.preload = 'auto';
                    video.src = video.dataset.managedSrc;
                }
                if (video.paused) video.play().catch(() => {});
            });
        };

        // Configure Swiper options
        const swiperOptions = {
            on: {
                init(swiper) { syncImages(swiper); syncVideos(swiper); },
                slideChange(swiper) { syncImages(swiper); syncVideos(swiper); },
                loopFix(swiper) { syncImages(swiper); syncVideos(swiper); },
                resize(swiper) { syncImages(swiper); syncVideos(swiper); },
                transitionEnd(swiper) { syncImages(swiper); syncVideos(swiper); },
                breakpoint(swiper) { if (swiper.initialized) { syncImages(swiper); syncVideos(swiper); } },
                setTranslate: syncImages,
                beforeDestroy() {
                    container.querySelectorAll('video[data-managed-src]').forEach(stopVideo);
                },
            },
            watchSlidesProgress: true,
            effect: effect,
            fadeEffect: { crossFade: true },
            coverflowEffect: { slideShadows: false },
            cubeEffect: { shadow: false, slideShadows: false },
            flipEffect: { slideShadows: false },
            cardsEffect: { slideShadows: false },
            creativeEffect: {
                prev: { shadow: false, translate: [0, 0, -400] },
                next: { translate: ["100%", 0, 0] },
            },
            direction: 'horizontal',
            speed: speed,
            spaceBetween: (effect === 'slide' || effect === 'coverflow') ? (container.dataset.spaceBetween || 0) : 0,
            loop: loop,
            grabCursor: draggable,
            allowTouchMove: draggable,
            slidesPerView: (effect === 'slide' || effect === 'coverflow') ? slidesPerView : 1,
            autoHeight: enableAutoHeight,
            rewind: loop ? false : rewind,
            navigation: enableNavigation ? {
                nextEl: `${swiperId} .swiper-button-next`,
                prevEl: `${swiperId} .swiper-button-prev`,
            } : false,
            pagination: enablePagination ? {
                el: paginationPlacement === 'outside' ? `.swiper-pagination-${container.id}-outside` : `${swiperId} .swiper-pagination`,
                clickable: true,
            } : false,
            scrollbar: enableScrollbar ? {
                el: `${swiperId} .swiper-scrollbar`,
                draggable: true,
            } : false,
        };

        // Add autoplay if enabled
        if (enableAutoplay) {
            swiperOptions.autoplay = {
                delay: finalAutoplayDelay,
                disableOnInteraction: autoplayDisableOnInteraction,
                pauseOnMouseEnter: autoplayPauseOnMouseEnter,
            };
        }

        // Conditional mousewheel
        if (enableMousewheel) {
            swiperOptions.mousewheel = {
                forceToAxis: true,
                releaseOnEdges: true
                // optional: sensitivity, invert
            };
        }

        // Initialize Swiper
        const instance = new Swiper(swiperId, swiperOptions);
        scope.cleanups.push(() => instance.destroy(true, true));
        if (!mediaReady) {
            instance.autoplay?.stop();
            const observer = scope.observer(IntersectionObserver, entries => {
                if (!entries.some(entry => entry.isIntersecting)) return;
                mediaReady = true;
                observer.disconnect();
                syncImages(instance);
                syncVideos(instance);
                if (enableAutoplay) instance.autoplay?.start();
            }, { rootMargin: '200px 0px', threshold: 0 });
            observer.observe(container);
        }
    });
}

Pure.registerPage('swiper', () => {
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
return module;
});
})();
