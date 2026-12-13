<template>
  <div class="pure-site-footer-navigation-preview">
    <nav
      v-if="columns.length"
      class="pure-site-footer-navigation-preview__columns"
      :style="previewStyle"
    >
      <div
        v-for="(column, columnIndex) in columns"
        :key="`footer-column-${columnIndex}`"
        class="pure-site-footer-navigation-preview__column"
      >
        <div
          v-if="column.title && column.title.trim()"
          class="pure-site-footer-navigation-preview__title"
        >
          {{ column.title }}
        </div>

        <div class="pure-site-footer-navigation-preview__items">
          <span
            v-for="(item, itemIndex) in visibleItems(column.items)"
            :key="`footer-item-${columnIndex}-${itemIndex}`"
            :class="{ 'pure-navigation-preview__link': hasLink(item) }"
          >
            {{ item.label }}
          </span>
        </div>
      </div>
    </nav>

    <span
      v-else
      class="pure-site-footer-navigation-preview__empty"
    >
      No footer columns
    </span>
  </div>
</template>

<script>
import navigationPreview from "../navigationPreview.js";
export default {
  props: { content: { type: Object, default: () => ({}) } },
  mixins: [navigationPreview],
  computed: {
    direction() {
      const value = this.content.direction;
      return ["row", "column"].includes(value) ? value : "row";
    },
    gap() {
      const value = this.content.gap || "s";
      return ["none", "xxs", "xs", "s", "m", "l", "xl", "xxl", "3xl", "4xl"].includes(value)
        ? value
        : "s";
    },
    previewStyle() {
      const phi = 1.618;
      const wide = this.editorWidth >= 600;
      const gaps = { none: 0, xxs: 1 / phi ** 2, xs: 1 / 1.309, s: 1,
        m: phi, l: phi ** 2, xl: phi ** 3, xxl: phi ** (wide ? 4 : 3),
        '3xl': phi ** (wide ? 5 : 3), '4xl': phi ** (wide ? 6 : 3) };
      return { ...this.navigationStyle, flexDirection: this.direction,
        gap: `${gaps[this.gap] ?? 1}em` };
    },
    columns() {
      const columns = Array.isArray(this.content.columns)
        ? this.content.columns
        : [];

      if (columns.length) {
        return columns;
      }

      // Keep existing blocks readable in the preview until they are converted.
      const legacyItems = Array.isArray(this.content.items)
        ? this.content.items
        : [];

      return legacyItems.length
        ? [{ title: "", items: legacyItems }]
        : [];
    }
  },
  methods: {
    visibleItems(items) {
      return (Array.isArray(items) ? items : []).filter(item =>
        item.label?.trim()
      );
    }
  }
};
</script>
