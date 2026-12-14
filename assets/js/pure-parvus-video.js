(() => {
/**
 * Parvus integration for Pure image + Kirby-hosted video lightboxes.
 *
 * Parvus remains responsible for the gallery, overlay and transitions.
 * For a Pure Video trigger, its helper image is retained for Parvus' own
 * bookkeeping while a real <video> is mounted into the active slide.
 */
function mount(scope) {
    let prvs = null;
    let observer = null;
    let activeTrigger = null;
    let thumbnailObserver = null;
    let imageSource = null;
    let hiddenThumbnail = null;
    let openingVideo = false;
    let videoAnimation = null;
    let mountedVideo = null;
    const outgoingVideos = new Set();

    function zoomOptions(video) {
        const style = getComputedStyle(video);
        const raw = style.getPropertyValue('--parvus-transition-duration').trim();
        const duration = parseFloat(raw) * (raw.endsWith('ms') ? 1 : 1000);
        return {
            duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : (Number.isFinite(duration) ? duration : 300),
            easing: style.getPropertyValue('--parvus-transition-timing-function').trim() || 'ease',
            fill: 'both'
        };
    }

    function sourceTransform(from, to) {
        if (!from.width || !from.height || !to.width || !to.height) return 'none';
        return `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
    }

    function moveVideo(video, parent, before = null) {
        const playing = !video.paused && !video.ended;
        if (typeof parent.moveBefore === 'function' && video.isConnected && parent.isConnected) {
            try { parent.moveBefore(video, before); } catch (_) { parent.insertBefore(video, before); }
        } else {
            parent.insertBefore(video, before);
        }
        if (playing && video.paused) video.play().catch(() => {});
    }

    function restoreVideo(switching = false) {
        const state = mountedVideo;
        if (!state) return;
        mountedVideo = null;
        videoAnimation?.cancel();
        videoAnimation = null;
        restoreState(state, switching);
    }

    function restoreState(state, switching = false) {
        const { video, placeholder, style, className } = state;
        if (placeholder.parentNode) {
            if (switching) video.style.setProperty('visibility', 'hidden', 'important');
            moveVideo(video, placeholder.parentNode, placeholder);
            if (style === null) video.removeAttribute('style');
            else video.setAttribute('style', style);
            video.className = className;
            placeholder.remove();
            if (switching) {
                // Hide only the handoff paint; do not change the saved inline style.
                video.classList.add('pure-parvus-switch-handoff');
                scope.frame(() => scope.frame(() => {
                    video.classList.remove('pure-parvus-switch-handoff');
                }));
            }
        }
    }

    function finishOutgoing(state) {
        if (!outgoingVideos.delete(state)) return;
        restoreState(state, true);
    }

    function deferOutgoingVideo() {
        const state = mountedVideo;
        if (!state) return;
        mountedVideo = null;
        outgoingVideos.add(state);
        const slider = state.video.closest('.parvus__slider');
        // Parvus has already changed the slider transform at select time.
        // Keep the outgoing video inside its slide until that motion ends.
        scope.frame(() => {
            if (!outgoingVideos.has(state)) return;
            const animations = slider?.getAnimations?.().filter(animation =>
                animation.transitionProperty === 'transform') || [];
            if (animations.length) {
                Promise.allSettled(animations.map(animation => animation.finished))
                    .then(() => finishOutgoing(state));
            } else {
                // Older browsers may not expose CSS transitions through WAAPI.
                scope.timeout(() => finishOutgoing(state), zoomOptions(state.video).duration);
            }
        });
    }

    function hideThumbnail(source = null) {
        if (hiddenThumbnail === source) return;
        hiddenThumbnail?.classList.remove('pure-parvus-thumbnail-hidden');
        hiddenThumbnail = source;
        hiddenThumbnail?.classList.add('pure-parvus-thumbnail-hidden');
    }

    function syncThumbnail() {
        const root = document.querySelector('.parvus');
        if (!root || root.getAttribute('aria-hidden') !== 'false') {
            hideThumbnail();
            imageSource = null;
            return;
        }
        // Parvus sets aria-hidden only after its return transition completes.
        if (root.classList.contains('parvus--is-closing')) return;
        const mounted = activeSlide()?.querySelector('.pure-parvus-video.is-visible');
        if (mounted && activeTrigger?.dataset?.parvusVideo) {
            hideThumbnail(activeTrigger);
            return;
        }
        const image = activeSlide()?.querySelector('.parvus__content > img');
        // Keep the original visible while the large image is still loading.
        // Parvus clears inline opacity when its opening transform starts.
        hideThumbnail(imageSource && image && image.style.opacity !== '0'
            ? imageSource : null);
    }

    function selectThumbnail(source) {
        imageSource = source && !source.dataset?.parvusVideo ? source : null;
        syncThumbnail();
    }

    const selector = '.pure-image-desktop a.lightbox, .pure-video-desktop a.lightbox';

    // Capture the actual video trigger before Parvus handles the click.
    // This is intentionally independent of Parvus' custom-event payload.
    scope.listen(document, 'click', event => {
        const trigger = event.target.closest(selector);
        if (!trigger) return;
        // Always update the pending source. Clicking an image after a video must
        // explicitly clear the previous video trigger instead of reusing it.
        activeTrigger = trigger.dataset?.parvusVideo ? trigger : null;
    }, true);


    const activeSlide = () =>
        document.querySelector('.parvus__slide[aria-hidden="false"]');

    function eventSource(event) {
        // Parvus 2.x exposes open as detail.source, while select in the
        // bundled build is nested once more as detail.detail.source.
        return event?.detail?.source || event?.detail?.detail?.source || null;
    }

    function removeMountedVideos(exceptSlide = null, switching = false) {
        if (mountedVideo && (!exceptSlide || !exceptSlide.contains(mountedVideo.video))) restoreVideo(switching);
        if (switching) return;
        document.querySelectorAll('.parvus__slide img.is-video-mounted').forEach(img => {
            if (exceptSlide && exceptSlide.contains(img)) return;
            img.classList.remove('is-video-mounted', 'pure-parvus-video-placeholder');
        });
    }

    function finishVideoClose() {
        const slide = activeSlide();
        const video = slide?.querySelector('.pure-parvus-video');
        const helper = slide?.querySelector('img.is-video-mounted');
        const trigger = activeTrigger;
        const source = mountedVideo?.placeholder;
        if (!video || !helper) { restoreVideo(); activeTrigger = null; return; }
        const current = video.getBoundingClientRect();
        videoAnimation?.cancel();
        videoAnimation = null;
        const base = video.getBoundingClientRect();
        video.classList.add('is-closing');
        const finish = () => {
            if (activeTrigger !== trigger || !mountedVideo) return;
            restoreVideo();
            hideThumbnail();
            if (helper.isConnected) helper.dispatchEvent(new Event('transitionend'));
            activeTrigger = null;
            removeMountedVideos();
        };
        if (!source || !video.classList.contains('is-visible')) {
            scope.frame(finish);
            return;
        }
        const target = source.getBoundingClientRect();
        videoAnimation = video.animate([
            { transform: sourceTransform(base, current) },
            { transform: sourceTransform(base, target) }
        ], zoomOptions(video));
        videoAnimation.finished.then(finish, () => {});
    }

    function mountVideo() {
        const root = document.querySelector('.parvus');
        if (!root || root.getAttribute('aria-hidden') !== 'false' || root.classList.contains('parvus--is-closing')) return false;
        const slide = activeSlide();
        if (!slide) return false;

        // Fallback: map Parvus' aria-label ("Image N/X") back to the Nth
        // lightbox trigger in <main>. This also covers keyboard/swipe navigation.
        if (!activeTrigger?.dataset?.parvusVideo) {
            const label = slide.getAttribute('aria-label') || '';
            const match = label.match(/(\d+)\s*\//);
            if (match) {
                const triggers = Array.from(document.querySelectorAll(`main ${selector}`));
                const candidate = triggers[Number(match[1]) - 1];
                if (candidate?.dataset?.parvusVideo) activeTrigger = candidate;
            }
        }

        if (!activeTrigger?.dataset?.parvusVideo) return false;

        const content = slide?.querySelector('.parvus__content');
        if (!slide || !content) return false;

        for (const state of outgoingVideos) {
            if (slide.contains(state.video)) finishOutgoing(state);
        }
        removeMountedVideos(slide);

        let video = content.querySelector('.pure-parvus-video');
        if (!video) {
            const helper = content.querySelector('img');
            if (helper) {
                helper.classList.add('pure-parvus-video-placeholder', 'is-video-mounted');
            }

            const source = activeTrigger.querySelector('video');
            if (!source) return false;
            const rect = source.getBoundingClientRect();
            const placeholder = document.createElement('div');
            placeholder.style.cssText = `display:block;width:100%;height:${rect.height}px;aspect-ratio:${rect.width} / ${rect.height};`;
            placeholder.setAttribute('aria-hidden', 'true');
            source.before(placeholder);
            mountedVideo = { video: source, placeholder, style: source.getAttribute('style'), className: source.className.replace(/\bpure-parvus-switch-handoff\b/g, '').trim() };
            video = source;
            video.classList.remove('pure-parvus-switch-handoff');
            video.classList.add('pure-parvus-video');
            moveVideo(video, content);

            // Mirror the configured Pure Video frame in the lightbox.
            // object-fit/object-position only create the same crop when the
            // lightbox video also has the block's configured aspect ratio.
            const objectFit = activeTrigger.dataset.parvusVideoObjectFit || 'contain';
            const objectPosition = activeTrigger.dataset.parvusVideoObjectPosition || 'center center';
            const frameWidth = Number(activeTrigger.dataset.parvusVideoWidth);
            const frameHeight = Number(activeTrigger.dataset.parvusVideoHeight);

            video.style.objectFit = objectFit;
            video.style.objectPosition = objectPosition;

            if (frameWidth > 0 && frameHeight > 0) {
                const ratio = frameWidth / frameHeight;
                video.style.aspectRatio = `${frameWidth} / ${frameHeight}`;
                video.style.width = `min(calc(100vw - 2rem), calc((100svh - 5rem) * ${ratio}))`;
                video.style.height = 'auto';
            }

            const zoom = openingVideo;
            openingVideo = false;
            video.style.setProperty('max-width', 'calc(100vw - 2rem)');
            video.style.setProperty('max-height', 'calc(100svh - 5rem)');
            const target = video.getBoundingClientRect();
            if (zoom) {
                videoAnimation?.cancel();
                videoAnimation = video.animate([
                    { transform: sourceTransform(target, rect) },
                    { transform: 'none' }
                ], zoomOptions(video));
            }
            video.classList.add('is-visible');
            hideThumbnail(activeTrigger);
        }

        return true;
    }

    function sync() {
        if (mountVideo()) return;
        scope.frame(mountVideo);
    }

    function observe() {
        observer?.disconnect();
        const root = document.querySelector('.parvus');
        if (!root) return;
        observer = scope.observer(MutationObserver, sync);
        observer.observe(root, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['aria-hidden']
        });
    }

    function init() {
        const desktop = window.innerWidth >= 992;

        if (desktop && !prvs) {
            prvs = new Parvus({
                selector,
                // Triggers already carry their explicit data-group.
                // Do not also group via <main>: Parvus would register the same
                // trigger once in the gallery pass and again in its selector pass.
                gallerySelector: null,
                captions: true,
                captionsSelector: 'self',
                captionsAttribute: 'data-parvus-caption',
                docClose: false,
                swipeClose: true,
                simulateTouch: true,
                threshold: 100,
                hideScrollbar: true
            });


            observe();
            const root = document.querySelector('.parvus');
            if (root) {
                thumbnailObserver = scope.observer(MutationObserver, syncThumbnail);
                thumbnailObserver.observe(root, {
                    subtree: true,
                    childList: true,
                    attributes: true,
                    attributeFilter: ['aria-hidden', 'class', 'style']
                });
            }

            prvs.on('open', event => {
                const source = eventSource(event);
                selectThumbnail(source);
                if (source?.dataset?.parvusVideo) activeTrigger = source;
                openingVideo = Boolean(activeTrigger);
                sync();
            });

            prvs.on('select', event => {
                videoAnimation?.cancel();
                videoAnimation = null;
                openingVideo = false;
                const source = eventSource(event);
                selectThumbnail(source);
                activeTrigger = source?.dataset?.parvusVideo ? source : null;
                deferOutgoingVideo();
                sync();
            });

            prvs.on('close', () => {
                for (const state of outgoingVideos) finishOutgoing(state);
                finishVideoClose();
            });
        } else if (!desktop && prvs) {
            videoAnimation?.cancel();
            videoAnimation = null;
            thumbnailObserver?.disconnect();
            thumbnailObserver = null;
            hideThumbnail();
            imageSource = null;
            observer?.disconnect();
            observer = null;
            for (const state of outgoingVideos) finishOutgoing(state);
            removeMountedVideos();
            prvs.destroy();
            prvs = null;
            activeTrigger = null;
        }
    }

    init();
    scope.listen(window, 'resize', init);
    scope.cleanups.push(() => { videoAnimation?.cancel(); hideThumbnail(); for (const state of outgoingVideos) finishOutgoing(state); removeMountedVideos(); prvs?.destroy(); });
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
registry.set('parvus-video', module);
if (false || document.readyState !== 'loading') module.init();
else document.addEventListener('DOMContentLoaded', () => module.init(), { once: true });
})();
