<template>
  <k-block-figure
    class="k-block-type-pure-video"
    :is-empty="isEmpty"
    empty-icon="video"
    empty-text="Select a video …"
    @open="open"
    @update="update"
  >
    <figure class="pure-video-preview">
      <div
        v-if="indicators.length"
        class="pure-media-preview__indicators"
      >
        <span
          v-for="indicator in indicators"
          :key="indicator"
          class="pure-preview__indicator"
        >
          {{ indicator }}
        </span>
      </div>

      <div
        class="pure-video-preview__frame"
        :class="frameClasses"
        :style="frameStyle"
      >
        <video
        v-if="video.url"
        class="pure-video-preview__media"
        :style="mediaStyle"
        :src="video.url"
        :poster="poster.url || null"
        :autoplay="autoplay"
        :loop="loop"
        :controls="controls"
        muted
        playsinline
        preload="auto"
        />

        <img
          v-else-if="poster.url"
          class="pure-video-preview__poster"
          :style="mediaStyle"
          :src="poster.url"
          alt=""
        >

        <div
          v-else-if="isExternal"
          class="pure-video-preview__external"
        >
          <k-icon type="video" />
          <span>External video</span>
        </div>
      </div>

      <figcaption
        v-if="content.caption"
        class="pure-video-preview__caption"
        :style="captionStyle"
        v-html="content.caption"
      />
    </figure>
  </k-block-figure>
</template>

<script>
import { captionPreview } from "../captionPreview.js";
import { mediaReferences } from "../mediaReferences.js";
export default {
  mixins: [captionPreview, mediaReferences(["video", "poster"])],
  props: { content: { type: Object, default: () => ({}) } },
  computed: {
    video() {
      return this.pureMedia.video?.[0] || {};
    },

    poster() {
      return this.pureMedia.poster?.[0] || {};
    },

    isExternal() {
      return this.content.location === "web" && Boolean(this.content.url);
    },

    isEmpty() {
      return !this.video.url && !this.isExternal;
    },

    autoplay() {
      return this.toBool(this.content.autoplay, true);
    },

    muted() {
      return this.toBool(this.content.muted, true) || this.autoplay;
    },

    loop() {
      return this.toBool(this.content.loop, true);
    },

    controls() {
      return this.toBool(this.content.controls, false);
    },

    activateLightbox() {
      return this.toBool(this.content.activatelightbox, false);
    },

    indicators() {
    const indicators = [];

    if (this.poster.url && !this.isExternal) {
        indicators.push("Poster");
    }

    if (this.autoplay && !this.isExternal) {
        indicators.push("Autoplay");
    }

    if (this.loop && !this.isExternal) {
        indicators.push("Loop");
    }

    if (this.controls && !this.isExternal) {
        indicators.push("Controls");
    }

    if (this.activateLightbox && !this.isExternal) {
        indicators.push("Lightbox");
    }

    return indicators;
    },

    frameClasses() {
      return {
        "is-rounded": this.content.corners === "rounded",
        "is-circle": this.content.corners === "circle",
      };
    },

    frameStyle() {
      const width = Number(this.content.width);
      const height = Number(this.content.height);

      if (width > 0 && height > 0) {
        return {
          aspectRatio: `${width} / ${height}`,
        };
      }

      return {};
    },

    mediaStyle() {
      const allowedFits = ["contain", "cover", "fill", "none", "scale-down"];
      const allowedPositions = [
        "left top", "center top", "right top",
        "left center", "center center", "right center",
        "left bottom", "center bottom", "right bottom",
      ];
      const objectFit = allowedFits.includes(this.content.objectfit)
        ? this.content.objectfit
        : "contain";
      const objectPosition = allowedPositions.includes(this.content.objectposition)
        ? this.content.objectposition
        : "center center";

      return { objectFit, objectPosition };
    },

    captionStyle() {
      const align = this.content.captiontextalign || "left";

      return {
        "--pure-preview-caption-color": this.pureCaptionColor,
        textAlign: ["left", "center", "right"].includes(align) ? align : "left",
      };
    },
  },

  methods: {
    toBool(value, fallback = false) {
      if (
        value === undefined ||
        value === null ||
        value === ""
      ) {
        return fallback;
      }

      return (
        value === true ||
        value === 1 ||
        value === "1" ||
        value === "true"
      );
    },
  },
};
</script>
