export const captionPreview = {
  data() {
    return { pureCaptionColor: "#808080" };
  },
  async created() {
    try {
      const response = await this.$api.get("pure-text-preview-settings");
      const data = response?.data || response || {};
      this.pureCaptionColor = data.colorFourth || "#808080";
    } catch (error) {
      console.warn("Pure Caption: Could not load site color.", error);
    }
  },
};
