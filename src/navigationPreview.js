export default {
  data() {
    return { siteSizes: { mobile: 16, tablet: 16 }, editorWidth: 0,
      colorTertiary: '#0000FF', underlineThickness: 'auto' };
  },
  mounted() {
    this.loadNavigationSettings();
    const field = this.$el.closest('.k-blocks-field, .k-field[data-type="blocks"], .k-field');
    const target = field?.querySelector('.k-blocks-list, .k-blocks-empty, .k-blocks') || field || this.$el;
    const update = () => { this.editorWidth = target.getBoundingClientRect().width; };
    update();
    this.navigationWidthObserver = new ResizeObserver(update);
    this.navigationWidthObserver.observe(target);
  },
  beforeUnmount() { this.navigationWidthObserver?.disconnect(); },
  computed: {
    navigationStyle() {
      // Both simulated desktop (1400px) and tablet (992px) use the tablet size in Pure.
      const base = this.editorWidth >= 600 ? this.siteSizes.tablet : this.siteSizes.mobile;
      return { fontSize: `${base}px`, '--pure-nav-link-color': this.colorTertiary,
        '--pure-nav-underline': this.underlineThickness };
    }
  },
  methods: {
    async loadNavigationSettings() {
      try {
        const response = await this.$api.get('pure-text-preview-settings');
        const data = response?.data || response || {};
        const mobile = Number(data.mobile) || 16;
        this.siteSizes = { mobile, tablet: Number(data.tablet) || mobile };
        this.colorTertiary = data.colorTertiary || '#0000FF';
        this.underlineThickness = data.underlineThickness || 'auto';
      } catch (error) { console.warn('Pure Navigation: Could not load site settings.', error); }
    },
    hasLink(item) {
      const present = value => Array.isArray(value) ? value.some(present) :
        value && typeof value === 'object' ? Object.values(value).some(present) :
        Boolean(String(value || '').trim());
      return present(item.link) || present(item.anchor);
    }
  }
};
