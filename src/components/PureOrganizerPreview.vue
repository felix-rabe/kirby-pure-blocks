<template>
  <k-block-figure
    class="k-block-type-pure-organizer"
    :is-empty="!loading && !visibleItems.length"
    empty-icon="grid"
    empty-text="No entries found."
    @open="open"
    @update="update"
  >
    <div ref="preview" class="pure-organizer-preview">
      <div
        v-if="indicators.length"
        class="pure-media-preview__indicators pure-organizer-preview__indicators"
      >
        <span
          v-for="indicator in indicators"
          :key="indicator"
          class="pure-preview__indicator"
        >
          {{ indicator }}
        </span>
      </div>

      <div v-if="loading" class="pure-organizer-preview__status">
        Loading entries …
      </div>

      <div v-else-if="error" class="pure-organizer-preview__status">
        {{ error }}
      </div>

      <div
        v-else-if="visibleItems.length"
        ref="grid"
        class="pure-organizer-preview__grid"
:class="[`is-${displayMode}`, `is-width-${widthMode}`]"
        :style="gridStyle"
      >
        <article
          v-for="item in visibleItems"
          :key="item.id"
          ref="item"
          class="pure-organizer-preview__item"
          :data-width-mode="itemWidthMode(item)"
        >
          <div
            v-if="hasThumbnail(item.thumbnail)"
            class="pure-organizer-preview__media"
            :class="thumbnailClasses(item.thumbnail)"
            :style="thumbnailFrameStyle(item.thumbnail)"
          >
            <img
              v-if="thumbnailType(item.thumbnail) === 'image'"
              :src="item.thumbnail.url"
              :alt="item.thumbnail.alt || ''"
              :style="thumbnailImageStyle(item.thumbnail)"
              @load="scheduleLayout"
            >

            <video
              v-else-if="thumbnailType(item.thumbnail) === 'video' && item.thumbnail.url"
              :style="thumbnailImageStyle(item.thumbnail)"
              :src="item.thumbnail.url"
              :poster="item.thumbnail.poster || null"
              muted
              autoplay
              loop
              playsinline
              preload="metadata"
              @loadedmetadata="scheduleLayout"
            />

            <img
              v-else-if="thumbnailType(item.thumbnail) === 'video' && item.thumbnail.poster"
              :style="thumbnailImageStyle(item.thumbnail)"
              :src="item.thumbnail.poster"
              alt=""
              @load="scheduleLayout"
            >

            <template v-else-if="thumbnailType(item.thumbnail) === 'swiper' && firstSwiperSlide(item.thumbnail)">
              <video
                v-if="firstSwiperSlide(item.thumbnail).type === 'video'"
                :src="firstSwiperSlide(item.thumbnail).url"
                muted
                autoplay
                loop
                playsinline
                preload="metadata"
                :style="thumbnailImageStyle(item.thumbnail)"
                @loadedmetadata="scheduleLayout"
              />
              <img
                v-else
                :src="firstSwiperSlide(item.thumbnail).url"
                :alt="firstSwiperSlide(item.thumbnail).alt || ''"
                :style="thumbnailImageStyle(item.thumbnail)"
                @load="scheduleLayout"
              >
            </template>

            <div
              v-else-if="thumbnailType(item.thumbnail) === 'video' && item.thumbnail.external"
              class="pure-organizer-preview__external-video"
            >
              External video
            </div>
          </div>
          <div
            v-else
            class="pure-organizer-preview__no-thumbnail"
          >
            No thumbnail found
          </div>

        </article>
      </div>
    </div>
  </k-block-figure>
</template>

<script>
import { previewSpace } from "../previewTokens.js";

export default {
  props: { content: { type: Object, default: () => ({}) } },
  data() {
    return {
      items: [],
      previewWidth: 0,
      loading: true,
      error: null,
      resizeObserver: null,
      layoutFrame: null,
    };
  },

  computed: {
    sourcePage() {
      const pages = Array.isArray(this.content.sourcepage)
        ? this.content.sourcepage
        : [];

      return pages[0] || null;
    },

    sourceKey() {
      return (typeof this.sourcePage === "string" ? this.sourcePage : this.sourcePage?.id) || "site";
    },

    displayMode() {
      const raw = this.content.displaymode ?? this.content.displayMode ?? "grid";
      const value = typeof raw === "object"
        ? (raw.value ?? raw.id ?? raw.text ?? "grid")
        : raw;

      return String(value).toLowerCase().includes("masonry")
        ? "masonry"
        : "grid";
    },

    widthMode() {
      const raw = this.content.widthmode ?? this.content.widthMode ?? "span";
      const value = typeof raw === "object"
        ? (raw.value ?? raw.id ?? raw.text ?? "span")
        : raw;

      const normalized = String(value).toLowerCase();
      if (normalized.includes("min")) return "minmax";
      return "span";
    },


    rowGap() {
      const raw = this.content.rowgap ?? this.content.rowGap ?? this.content.gap ?? "s";
      return typeof raw === "object"
        ? (raw.value ?? raw.id ?? raw.text ?? "s")
        : String(raw);
    },

    columnGap() {
      const raw = this.content.columngap ?? this.content.columnGap ?? this.content.gap ?? "s";
      return typeof raw === "object"
        ? (raw.value ?? raw.id ?? raw.text ?? "s")
        : String(raw);
    },

    previewRowGap() {
      return previewSpace(this.rowGap, "s");
    },

    previewColumnGap() {
      return previewSpace(this.columnGap, "s");
    },

    gridStyle() {
      return { display: "block", position: "relative" };
    },

    tagFilter() {
      return this.toBool(this.content.tagfilter, false);
    },

    groupFilter() {
      return this.toBool(this.content.groupfilter, false);
    },

    dateFilter() {
      return this.toBool(this.content.datefilter, false);
    },

    filterMulti() {
      return this.toBool(this.content.filtermulti, false);
    },

    filterSticky() {
      return this.toBool(this.content.filtersticky, false);
    },

    itemScaler() {
      return this.toBool(this.content.itemscaler, false);
    },

    showTags() {
      return this.toBool(this.content.showtags, false);
    },

    showGroups() {
      return this.toBool(this.content.showgroups, false);
    },

    showPageTitle() {
      return this.toBool(this.content.showpagetitle, false);
    },

    indicators() {
      const indicators = [
        this.displayMode === "masonry" ? "Masonry" : "Grid",
        this.widthMode === "minmax" ? "Min–Max Width" : "Span Width",
      ];
      if (this.tagFilter) indicators.push("Tag Filter");
      if (this.groupFilter) indicators.push("Group Filter");
      if (this.dateFilter) indicators.push("Date Filter");
      if (this.filterMulti) indicators.push("Multi-select");
      if (this.filterSticky) indicators.push("Sticky Filter");
      if (this.itemScaler) indicators.push("Scaler");
      if (this.showTags) indicators.push(
        (this.content.tagsposition ?? this.content.tagsPosition) === "outside"
          ? "Tags Outside"
          : "Tags Inside"
      );
      if (this.showGroups) indicators.push("Groups");
      if (this.showPageTitle) indicators.push("Page Title");
      return indicators;
    },

    prefilteredItems() {
      let items = [...this.items];
      const tags = this.normalizeTags(this.content.filterbytags);
      const groups = this.normalizeTags(this.content.filterbygroups);

      if (tags.length) {
        items = items.filter((item) =>
          (item.tags || []).some((tag) => tags.includes(tag))
        );
      }

      if (groups.length) {
        items = items.filter((item) =>
          (item.groups || []).some((group) => groups.includes(group))
        );
      }

      if (this.toBool(this.content.ordertoggle, false)) {
        items.reverse();
      }

      const limit = Number(this.content.limititems || 0);
      if (limit > 0) {
        items = items.slice(0, limit);
      }

      return items;
    },

    visibleItems() {
      return this.prefilteredItems;
    },
  },

  watch: {
    sourceKey() {
      this.loadItems();
    },

    displayMode() {
      this.scheduleLayout();
    },

    widthMode() {
      this.scheduleLayout();
    },

    rowGap() {
      this.scheduleLayout();
    },

    columnGap() {
      this.scheduleLayout();
    },

    visibleItems() {
      this.scheduleLayout();
    },
  },

  mounted() {
    this.resizeObserver = new ResizeObserver(([entry]) => {
      const field = this.$refs.preview?.closest('.k-blocks-field, .k-field[data-type="blocks"]') || this.$refs.preview?.closest('.k-field');
      const target = field?.querySelector('.k-blocks-list, .k-blocks-empty, .k-blocks') || field;
      this.previewWidth = target ? target.getBoundingClientRect().width : (entry?.contentRect?.width || 0);
      this.scheduleLayout();
    });
    if (this.$refs.preview) {
      this.resizeObserver.observe(this.$refs.preview);
      const field = this.$refs.preview.closest('.k-blocks-field, .k-field[data-type="blocks"]') || this.$refs.preview.closest('.k-field');
      const target = field?.querySelector('.k-blocks-list, .k-blocks-empty, .k-blocks') || field;
      if (target) this.resizeObserver.observe(target);
    }

    this.$panel?.events?.on?.("page.sort", this.onPageChange);
    this.$panel?.events?.on?.("page.changeStatus", this.onPageChange);
    this.loadItems();
  },

  beforeUnmount() {
    this.$panel?.events?.off?.("page.sort", this.onPageChange);
    this.$panel?.events?.off?.("page.changeStatus", this.onPageChange);
    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.layoutFrame) cancelAnimationFrame(this.layoutFrame);
  },

  methods: {
    onPageChange() {
      this.loadItems();
    },

    toBool(value, fallback = false) {
      if (value === undefined || value === null || value === "") {
        return fallback;
      }

      return value === true || value === 1 || value === "1" || value === "true";
    },

    normalizeTags(value) {
      if (Array.isArray(value)) {
        return value
          .map((tag) => typeof tag === "string" ? tag : tag?.value || tag?.text || "")
          .map((tag) => tag.trim())
          .filter(Boolean);
      }

      if (typeof value === "string") {
        return value.split(",").map((tag) => tag.trim()).filter(Boolean);
      }

      return [];
    },

    async loadItems() {
      this.loading = true;
      this.error = null;

      try {
        const source = encodeURIComponent(this.sourceKey.startsWith("page://") ? this.sourceKey : this.sourceKey.replaceAll("/", "+"));
        const response = await this.$api.get(`organizer-preview/${source}`);
        this.items = Array.isArray(response?.items) ? response.items : [];
      } catch (error) {
        console.error("Could not load organizer preview:", error);
        this.items = [];
        this.error = "Could not load organizer entries.";
      } finally {
        this.loading = false;
        this.scheduleLayout();
      }
    },

    itemSpan(item) {
      return Math.max(1, Math.min(12, Number(item.thumbnailWidth || 6)));
    },

    itemWidthMode(item) {
      return ["span", "minmax"].includes(item.thumbnailWidthMode)
        ? item.thumbnailWidthMode : this.widthMode;
    },

    organizerElements() {
      const grid = this.$refs.grid;
      if (!grid) return [];

      return Array.from(
        grid.querySelectorAll(":scope > .pure-organizer-preview__item")
      );
    },

    resetMasonry() {
      const grid = this.$refs.grid;
      const items = this.organizerElements();

      if (grid) grid.style.height = "";

      items.forEach((element) => {
        element.style.position = "";
        element.style.left = "";
        element.style.top = "";
        element.style.width = "";
      });
    },

    layoutMasonry() {
      const grid = this.$refs.grid;
      const elements = this.organizerElements();

      if (!grid || !elements.length) return;

      const containerWidth = grid.clientWidth;
      if (!containerWidth) return;

      // Masonry is absolutely positioned, so CSS gap does not lay items out for us.
      // Convert the preview gap lengths (including rem values such as XL) to px
      // and use those exact values in the masonry coordinates.
      const toPixels = (value) => {
        const text = String(value || "0").trim();
        const number = Number.parseFloat(text);
        if (!Number.isFinite(number)) return 0;
        if (text.endsWith("rem")) {
          const rootSize = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
          return number * rootSize;
        }
        return number;
      };
      const gutterX = toPixels(this.previewColumnGap);
      const gutterY = toPixels(this.previewRowGap);

      // Preview uses the frontend default size scale, not project CSS overrides.
      const columnWidth = (containerWidth - 11 * gutterX) / 12;
      const mins = [60,170,280,410,520,630,740,850,960,1070,1180,1290];
      const maxs = [140,250,360,490,600,710,820,930,1040,1150,1260,1370];
      const placed = [];
      let x = 0, y = 0, rowHeight = 0;
      elements.forEach((element, index) => {
        const item = this.visibleItems[index];
        const mobile = this.previewWidth > 0 && this.previewWidth < 600;
        const span = mobile ? 12 : this.itemSpan(item);
        let width = columnWidth * span + gutterX * (span - 1);
        if (!mobile && this.itemWidthMode(item) === "minmax") {
          const preferred = Math.max(mins[span - 1], Math.min(maxs[span - 1], width));
          const columns = Math.max(1, Math.floor((containerWidth + gutterX) / Math.max(1, preferred * .90 + gutterX)));
          width = (containerWidth - gutterX * (columns - 1)) / columns;
        }
        width = Math.max(0, Math.min(containerWidth, width));
        element.style.position = "absolute";
        element.style.width = `${width}px`;
        const height = element.getBoundingClientRect().height;
        if (this.displayMode === "masonry") {
          const candidates = [0, ...placed.flatMap(r => [r.x + r.width + gutterX, r.x - width - gutterX])]
            .filter(v => v >= -.5 && v + width <= containerWidth + .5)
            .map(v => Math.max(0, Math.min(containerWidth - width, v)));
          x = 0; y = Infinity;
          candidates.forEach(v => {
            const top = placed.reduce((h, r) => v < r.x + r.width + gutterX - .5 && v + width + gutterX > r.x + .5 ? Math.max(h, r.y + r.height + gutterY) : h, 0);
            if (top < y - .5 || (Math.abs(top - y) <= .5 && v < x)) { x = v; y = top; }
          });
        } else if (x > 0 && x + width > containerWidth + .5) {
          x = 0; y += rowHeight + gutterY; rowHeight = 0;
        }
        element.style.left = `${x}px`;
        element.style.top = `${y}px`;
        placed.push({ x, y, width, height });
        if (this.displayMode !== "masonry") { x += width + gutterX; rowHeight = Math.max(rowHeight, height); }
      });
      grid.style.height = `${placed.reduce((h, r) => Math.max(h, r.y + r.height), 0)}px`;
    },

    scheduleLayout() {
      this.$nextTick(() => {
        if (this.layoutFrame) cancelAnimationFrame(this.layoutFrame);
        this.layoutFrame = requestAnimationFrame(() => this.layoutMasonry());
      });
    },

    thumbnailType(thumbnail) {
      if (!thumbnail) return null;
      return thumbnail.type || (thumbnail.url ? "image" : null);
    },

    firstSwiperSlide(thumbnail) {
      return Array.isArray(thumbnail?.slides)
        ? thumbnail.slides.find((slide) => slide?.url) || null
        : null;
    },

    hasThumbnail(thumbnail) {
      const type = this.thumbnailType(thumbnail);

      if (type === "image") return Boolean(thumbnail?.url);
      if (type === "video") return Boolean(thumbnail?.url || thumbnail?.poster || thumbnail?.external);
      if (type === "swiper") return Boolean(this.firstSwiperSlide(thumbnail));

      return false;
    },

    thumbnailClasses(thumbnail) {
      return {
        'is-rounded': thumbnail.corners === 'rounded',
        'is-circle': thumbnail.corners === 'circle',
        'has-border': thumbnail.border === true,
      };
    },

    thumbnailFrameStyle(thumbnail) {
      const style = {};
      const type = this.thumbnailType(thumbnail);

      if (type === 'image' && thumbnail.crop && thumbnail.ratio) {
        style.aspectRatio = String(thumbnail.ratio).replace('/', ' / ');
      }

      if (type === 'video' && Number(thumbnail.width) > 0 && Number(thumbnail.height) > 0) {
        style.aspectRatio = `${thumbnail.width} / ${thumbnail.height}`;
      }

      if (type === 'swiper' && thumbnail.aspectRatio && thumbnail.aspectRatio !== 'auto') {
        style.aspectRatio = String(thumbnail.aspectRatio).replace(':', ' / ');
      }

      if (thumbnail.border && thumbnail.borderColor) {
        style.borderColor = thumbnail.borderColor;
      }

      return style;
    },

    thumbnailImageStyle(thumbnail) {
      const type = this.thumbnailType(thumbnail);

      return {
        objectFit: type === 'swiper'
          ? (thumbnail.imageFit || 'cover')
          : (thumbnail.crop ? 'cover' : 'contain'),
      };
    },
  },
};
</script>
