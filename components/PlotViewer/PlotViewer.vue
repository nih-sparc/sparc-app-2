<template>
  <div class="plot-viewer-page">
    <div class="container p-0">
      <div class="plot-container" v-loading="isLoading">
        <client-only>
          <PlotVuer
            v-if="dataSource && metadata?.attrs"
            :data-source="dataSource"
            :metadata="metadata"
            :supplemental-data="supplementalData"
            @error="handlePlotDataError"
          />
        </client-only>
      </div>
      <plot-viewer-metadata
        :plotType="plotType"
        :file="file"
        :datasetInfo="datasetInfo"
        @download-file="$emit('download-file', $event)"
      />
    </div>
  </div>
</template>

<script setup>
import { pathOr } from "ramda";
import PlotViewerMetadata from "@/components/ViewersMetadata/PlotViewerMetadata.vue";

import discover from "@/services/discover";
import { failMessage } from "@/utils/notification-messages";

// PlotVuer (and the libraries that draw its plots) is only loaded when a plot is shown.
const PlotVuer = defineAsyncComponent(async () => {
  const [{ PlotVuer }] = await Promise.all([
    import("@abi-software/plotvuer"),
    import("@abi-software/plotvuer/dist/style.css"),
  ]);
  return PlotVuer;
});

const { plotInfo, file, datasetInfo } = defineProps({
  plotInfo: {
    type: Object,
    default: () => {
      return {
        share_link: "",
        status: "",
      };
    },
  },
  file: {
    type: Object,
    default: () => {},
  },
  datasetInfo: {
    type: Object,
    default: () => {},
  },
});

const metadata = ref(null);
// The links of the file and of its supplemental file (e.g. its header), which PlotVuer
// downloads and plots. They are only set once both are known, so that the file is only
// loaded once.
const dataSource = ref(null);
const supplementalData = ref([]);
const failed = ref(false);

const isLoading = computed(() => !toValue(dataSource) && !toValue(failed));
const plotType = computed(() =>
  pathOr("", ["attrs", "style"], toValue(metadata))
);

function handlePlotDataError(error) {
  failed.value = true;
  if (error?.message === "Not Found") {
    failMessage("Some of the data for the plot is missing or incorrectly referenced, unable to show plot data.");
  } else {
    failMessage(`An unknown error occured, unable to show plot data: ${error?.message}`)
  }
}

function isArrayWithEmptyString(arr) {
  return arr instanceof Array && arr.length === 1 && arr[0] === "";
}

let request = 0;

watch(
  [() => plotInfo, () => datasetInfo],
  () => {
    const { id, version } = toValue(datasetInfo);
    const currentRequest = ++request;
    dataSource.value = null;
    supplementalData.value = [];
    failed.value = false;

    try {
      metadata.value = JSON.parse(
        toValue(plotInfo).datacite.supplemental_json_metadata.description
      );
    } catch {
      metadata.value = null;
      failed.value = true;
      failMessage("Metadata for plot is invalid, unable to show plot data.");
      return;
    }
    let apiCalls = [
      discover.viewLink(id, version, `files/${toValue(plotInfo).dataset.path}`),
    ];
    const supplementedBy = toValue(plotInfo).datacite.isSupplementedBy?.path ?? [];
    if (supplementedBy.length > 0 && !isArrayWithEmptyString(supplementedBy)) {
      apiCalls.push(discover.viewLink(id, version, `files/${supplementedBy[0]}`));
    }
    Promise.allSettled(apiCalls).then(([fileLink, supplementLink]) => {
      // Another plot has been asked for in the meantime.
      if (currentRequest !== request) return;
      if (fileLink.status !== "fulfilled") {
        handlePlotDataError(fileLink.reason);
        return;
      }
      if (supplementLink?.status === "fulfilled") {
        supplementalData.value = [{ url: supplementLink.value }];
      }
      dataSource.value = { url: fileLink.value };
    });
  },
  { immediate: true, deep: true }
);
</script>

<style lang="scss">
@import "sparc-design-system-components-2/src/assets/_variables.scss";

.plot-container {
  margin-top: 1.5rem;
  max-width: calc(100% - 48px);
  // PlotVuer fills its container.
  height: 70vh;
  min-height: 480px;
}

.map-icon {
  color: $purple;
}

.page-heading {
  margin-bottom: 1.375rem;
}

.container {
  padding: 0;
}
</style>
