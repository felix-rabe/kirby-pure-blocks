export async function resolveMedia(api, value) {
  const refs = Array.isArray(value) ? value : value ? [value] : [];
  return (await Promise.all(refs.map(async (ref) => {
    if (ref?.url) return ref;
    const id = typeof ref === "string" ? ref : ref?.uuid || ref?.id;
    if (!id) return null;
    try {
      const response = await api.get("pure-media-reference", { id });
      const file = response?.data || response;
      return file?.url ? file : null;
    } catch (error) {
      console.warn("Pure: could not resolve media reference", error);
      return null;
    }
  }))).filter(Boolean);
}

export function mediaReferences(fields) {
  return {
    data() { return { pureMedia: {}, pureMediaGeneration: 0 }; },
    watch: {
      content: { deep: true, immediate: true, handler() { this.resolvePureMedia(); } }
    },
    beforeUnmount() { this.pureMediaGeneration++; },
    methods: {
      async resolvePureMedia() {
        const generation = ++this.pureMediaGeneration;
        const entries = await Promise.all(fields.map(async field => [field, await resolveMedia(this.$api, this.content?.[field])]));
        if (generation === this.pureMediaGeneration) this.pureMedia = Object.fromEntries(entries);
      }
    }
  };
}
