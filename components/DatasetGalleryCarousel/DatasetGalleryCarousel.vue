<template>
  <gallery
    v-if="enabled && items.length"
    class="dataset-gallery-carousel"
    galleryItemType="fileViewer"
    :items="items"
    :cardWidth="10"
    :showCardDetails="false"
    @card-clicked="$router.push(link)"
  />
  <slot v-else />
</template>

<script>
import Gallery from '@/components/Gallery/Gallery.vue'
import { useViewerAssets } from '@/composables/useViewerAssets'

// Keeps the carousel's pager narrow enough for a search result row.
const MAX_IMAGES = 5

/**
 * A dataset's processed images as a small carousel, for the data page's Gallery View.
 * Renders its default slot (e.g. the dataset banner) when disabled or the dataset has no
 * images. Images are fetched the first time it is enabled. Clicking one opens `link`.
 */
export default {
  name: 'DatasetGalleryCarousel',
  components: { Gallery },
  props: {
    datasetId: { type: [Number, String], required: true },
    enabled: { type: Boolean, default: false },
    // Route to open when an image is clicked.
    link: { type: [Object, String], required: true },
  },
  setup() {
    const { fetchDatasetThumbnails } = useViewerAssets()
    return { fetchDatasetThumbnails }
  },
  data() {
    return { items: [], fetched: false }
  },
  watch: {
    enabled: {
      immediate: true,
      handler(enabled) {
        if (enabled && !this.fetched && import.meta.client) this.fetchItems()
      },
    },
  },
  methods: {
    // TODO: limit to images tagged "highlighted" once packages-service supports it.
    async fetchItems() {
      this.fetched = true
      const thumbnails = await this.fetchDatasetThumbnails(this.datasetId)
      this.items = thumbnails.slice(0, MAX_IMAGES).map(t => ({
        id: t.packageId,
        type: 'Image',
        thumbnail: t.thumbnailUrl,
        userData: { packageId: t.packageId },
      }))
    },
  },
}
</script>

<style lang="scss" scoped>
.dataset-gallery-carousel {
  width: 18rem;
}
</style>
