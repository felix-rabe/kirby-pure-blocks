<template>
  <k-block-figure class="k-block-type-pure-accordion" :is-empty="!items.length" empty-icon="list-bullet" empty-text="Add items …" @open="open" @update="update">
    <div v-if="titleSize || contentSize" class="pure-accordion-preview__indicators">
      <span v-if="titleSize" class="pure-preview__indicator">TITLE SIZE {{ titleSize.toUpperCase() }}</span>
      <span v-if="contentSize" class="pure-preview__indicator">CONTENT SIZE {{ contentSize.toUpperCase() }}</span>
    </div>
    <div class="pure-accordion-preview">
      <details v-for="(item, index) in items" :key="index" @click.stop>
        <summary :style="{ fontSize: previewFontSize(titleSize) }">
          <span>{{ item.title }}</span><svg v-if="iconType === 'plus'" class="pure-accordion-preview__plus" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path class="pure-accordion-preview__plus-vertical" d="M12 5v14"/></svg><svg v-else class="pure-accordion-preview__arrow" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>
        </summary>
        <div class="pure-accordion-preview__content" :style="{ fontSize: previewFontSize(contentSize), '--color-tertiary': colorTertiary, '--text-underline-thickness': underlineThickness }" v-html="item.text" />
      </details>
    </div>
  </k-block-figure>
</template>
<script>
export default {
  props: { content: { type: Object, default: () => ({}) } },
  data() {
    return {
      siteSizes: { mobile: 16, tablet: 16, desktop: 16 },
      colorTertiary: '#0000FF',
      underlineThickness: 'auto',
      editorWidth: 0,
    };
  },

  mounted() {
    this.loadSiteSizes();
    this.$nextTick(() => {
      const field = this.$el.closest('.k-blocks-field, .k-field[data-type="blocks"], .k-field');
      this.previewContainer = field?.querySelector('.k-blocks-list, .k-blocks-empty, .k-blocks') || field || this.$el;
      this.widthObserver = new ResizeObserver(() => {
        this.editorWidth = this.previewContainer.getBoundingClientRect().width;
      });
      this.widthObserver.observe(this.previewContainer);
      this.editorWidth = this.previewContainer.getBoundingClientRect().width;
    });
  },

  beforeUnmount() {
    this.widthObserver?.disconnect();
  },

  computed: {
    iconType() { return this.content.icontype === "plus" ? "plus" : "arrow"; },
    items() { return Array.isArray(this.content.items) ? this.content.items : []; },
    titleSize() { return this.validSize(this.content.titlefontsize); },
    contentSize() { return this.validSize(this.content.contentfontsize); },
  },
  methods: {
    validSize(value) {
      const size = String(value || "").toLowerCase();
      return ["xxs", "xs", "s", "sm", "m", "ml", "l", "xl", "xxl", "3xl", "4xl"].includes(size) ? size : "";
    },
    previewFontSize(size) {
      // Match Pure frontend's size utility classes, including mobile fallbacks.
      const desktopOrTablet = this.editorWidth >= 600;
      const sizes = {
        xxs: 1 / (1.618 * 1.618), xs: 1 / 1.309, s: 1,
        sm: desktopOrTablet ? 1.309 : 1,
        m: 1.618, ml: 1.618 * 1.309, l: 1.618 * 1.618,
        xl: desktopOrTablet ? 1.618 ** 3 : 1.618 ** 2,
        xxl: desktopOrTablet ? 1.618 ** 4 : 1.618 ** 2,
        '3xl': desktopOrTablet ? 1.618 ** 5 : 1,
        '4xl': desktopOrTablet ? 1.618 ** 6 : 1,
      };
      const base = this.editorWidth >= 600 ? this.siteSizes.tablet : this.siteSizes.mobile;
      return `${base * (sizes[size] || 1)}px`;
    },
    async loadSiteSizes() {
      try {
        const response = await this.$api.get('pure-text-preview-settings');
        const data = response?.data || response || {};
        const mobile = Number(data.mobile) || 16;
        const tablet = Number(data.tablet) || mobile;
        this.siteSizes = { mobile, tablet, desktop: Number(data.desktop) || tablet };
        this.colorTertiary = data.colorTertiary || '#0000FF';
        this.underlineThickness = data.underlineThickness || 'auto';
      } catch (error) {
        console.warn('Pure Accordion: Could not load site typography settings.', error);
      }
    },
  },
};
</script>
<style scoped>
.pure-accordion-preview__indicators { display: flex; align-items: center; gap: .5rem; margin-bottom: .5rem; flex-wrap: wrap; pointer-events: none; }
.pure-accordion-preview { font-family: "TeX Gyre Heros", helvetica, arial, sans-serif; width: 100%; overflow-wrap: anywhere; }
.pure-accordion-preview details { border-top: 1px solid currentColor; }
.pure-accordion-preview details:last-child { border-bottom: 1px solid currentColor; }
.pure-accordion-preview summary { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1rem 0; cursor: pointer; list-style: none; line-height: 1.2; }
.pure-accordion-preview summary::-webkit-details-marker { display: none; }
.pure-accordion-preview__arrow { flex: 0 0 auto; display: block; width: 1em; height: 1em; transition: transform .2s ease; }
.pure-accordion-preview details[open] .pure-accordion-preview__arrow { transform: rotate(180deg); }
@media (prefers-reduced-motion: reduce) { .pure-accordion-preview__arrow { transition: none; } }
.pure-accordion-preview__content { padding-bottom: 1rem; line-height: 1.4; }
.pure-accordion-preview__content :deep(a) { color: var(--color-tertiary); text-decoration: underline; text-decoration-thickness: var(--text-underline-thickness); }
 .pure-accordion-preview__plus { flex: 0 0 auto; display: block; width: 1em; height: 1em; }
.pure-accordion-preview__plus-vertical { transition: opacity .2s ease; }
.pure-accordion-preview details[open] .pure-accordion-preview__plus-vertical { opacity: 0; }
@media (prefers-reduced-motion: reduce) { .pure-accordion-preview__plus-vertical { transition: none; } }
</style>
