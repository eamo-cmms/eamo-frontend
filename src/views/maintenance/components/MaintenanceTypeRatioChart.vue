<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { nextTick, ref, watch } from 'vue';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { Empty, Spin } from 'ant-design-vue';
import { $t } from '#/locales';

interface TypeRatioItem {
  type: string;
  name: string;
  value: number;
}

const props = defineProps<{
  data: TypeRatioItem[];
  loading?: boolean;
}>();

const { isDark } = usePreferences();
const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

// Hệ màu lạnh (Cool tone palette)
const TYPE_COLORS: Record<string, string> = {
  periodic: '#2563eb',    // Cool Cobalt Blue (Định kỳ)
  corrective: '#0d9488',  // Cool Emerald Teal (Đột xuất)
  preventive: '#6366f1',  // Cool Indigo (Phòng ngừa)
  inspection: '#38bdf8',  // Cool Sky Blue (Kiểm tra)
};

async function renderChart() {
  if (props.loading) {
    return;
  }

  await nextTick();
  if (!chartRef.value) {
    return;
  }

  const textColor = isDark.value ? '#cbd5e1' : '#4b5563';
  const timesUnit = $t('page.ops.timesUnit') || 'lần';

  const chartData = props.data.map((item) => ({
    name: item.name || item.type,
    value: item.value,
    itemStyle: {
      color: TYPE_COLORS[item.type.toLowerCase()] || '#64748b',
    },
  }));

  renderEcharts({
    tooltip: {
      trigger: 'item',
      formatter: `{b}: <b>{c} ${timesUnit}</b> ({d}%)`,
    },
    legend: {
      bottom: '2%',
      left: 'center',
      textStyle: {
        color: textColor,
        fontSize: 12,
      },
    },
    series: [
      {
        name: $t('page.ops.chartTypeRatioTitle') || 'Loại hình bảo trì',
        type: 'pie',
        radius: ['50%', '72%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: false,
        itemStyle: {
          borderRadius: 6,
          borderColor: isDark.value ? '#1e293b' : '#fff',
          borderWidth: 2,
        },
        label: {
          show: false,
        },
        emphasis: {
          scale: true,
          scaleSize: 6,
          label: {
            show: false,
          },
        },
        labelLine: {
          show: false,
        },
        data: chartData,
      },
    ],
  });
}

watch(
  [() => props.data, () => props.loading, () => isDark.value],
  () => {
    renderChart();
  },
  { deep: true, immediate: true },
);
</script>

<template>
  <div class="border border-border rounded-xl p-4 bg-card flex flex-col h-[320px]">
    <div class="mb-2 flex items-center justify-between">
      <h5 class="text-sm font-bold text-foreground uppercase tracking-wider m-0">
        {{ $t('page.ops.chartTypeRatioTitle') || 'Phân loại Hình thức Bảo trì' }}
      </h5>
    </div>
    <Spin :spinning="props.loading">
      <div v-if="props.data && props.data.some(d => d.value > 0)" class="h-[250px]">
        <EchartsUI ref="chartRef" height="250px" />
      </div>
      <div v-else class="py-12 flex justify-center">
        <Empty :description="$t('page.ops.noChartData') || 'Chưa có dữ liệu thống kê'" />
      </div>
    </Spin>
  </div>
</template>
