<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { nextTick, ref, watch } from 'vue';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { Empty, Spin } from 'ant-design-vue';
import { $t } from '#/locales';

interface TopEquipmentItem {
  equipment_id: string;
  name: string;
  code: string;
  count: number;
}

const props = defineProps<{
  data: TopEquipmentItem[];
  loading?: boolean;
}>();

const { isDark } = usePreferences();
const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

async function renderChart() {
  if (props.loading) {
    return;
  }

  await nextTick();
  if (!chartRef.value) {
    return;
  }

  const axisTextColor = isDark.value ? '#f1f5f9' : '#334155';
  const textColor = isDark.value ? '#cbd5e1' : '#4b5563';

  // Reverse so highest is on top
  const sortedData = [...props.data].reverse();
  const timesText = $t('page.ops.timesUnit') || 'lần';

  renderEcharts({
    grid: {
      bottom: '5%',
      containLabel: true,
      left: '3%',
      right: '12%',
      top: '6%',
    },
    series: [
      {
        barWidth: '45%',
        data: sortedData.map((item) => item.count),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: '#2563eb',
        },
        label: {
          show: true,
          position: 'right',
          color: textColor,
          fontWeight: 'normal',
          formatter: `{c} ${timesText}`,
        },
        name: $t('page.ops.colMaintenanceCount') || 'Số lần bảo trì',
        type: 'bar',
      },
    ],
    textStyle: {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      color: textColor,
    },
    tooltip: {
      axisPointer: { type: 'shadow' },
      formatter: (params: unknown) => {
        const list = params as {
          dataIndex: number;
          marker: string;
          name: string;
          seriesName: string;
          value: number;
        }[];
        if (!Array.isArray(list) || list.length === 0) {
          return '';
        }
        const item = sortedData[list[0]?.dataIndex];
        const fullName = item?.name ? ` (${item.name})` : '';
        return `<b>${item?.code || list[0]?.name}</b>${fullName}<br/>${list[0]?.marker} ${list[0]?.seriesName}: <b>${list[0]?.value} ${timesText}</b>`;
      },
      trigger: 'axis',
    },
    xAxis: {
      axisLabel: {
        color: axisTextColor,
        fontSize: 12,
      },
      type: 'value',
      minInterval: 1,
    },
    yAxis: {
      axisLabel: {
        color: axisTextColor,
        fontSize: 12,
        fontWeight: 'normal',
      },
      data: sortedData.map((item) => item.code || item.name),
      type: 'category',
    },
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
        {{ $t('page.ops.chartTopMaintainedTitle') || 'Top Thiết bị bảo trì nhiều nhất' }}
      </h5>
    </div>
    <Spin :spinning="props.loading">
      <div v-if="props.data && props.data.length > 0" class="h-[250px]">
        <EchartsUI ref="chartRef" height="250px" />
      </div>
      <div v-else class="py-12 flex justify-center">
        <Empty :description="$t('page.ops.noChartData') || 'Chưa có dữ liệu thống kê'" />
      </div>
    </Spin>
  </div>
</template>
