<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { nextTick, ref, watch } from 'vue';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { Empty, SkeletonInput, Spin } from 'ant-design-vue';
import { $t } from '#/locales';

interface TopEquipmentItem {
  equipment_id: string;
  name: string;
  code: string;
  count: number;
}

const props = withDefaults(
  defineProps<{
    data: TopEquipmentItem[];
    loading?: boolean;
  }>(),
  {
    data: () => [],
    loading: false,
  },
);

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

  const axisTextColor = isDark.value ? '#cbd5e1' : '#475569';
  const textColor = isDark.value ? '#94a3b8' : '#64748b';
  const splitLineColor = isDark.value ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';

  // Reverse so highest is on top
  const sortedData = [...props.data].reverse();
  const timesText = $t('page.ops.timesUnit') || 'lần';
  const seriesName = $t('page.ops.colMaintenanceCount') || 'Số lần bảo trì';

  renderEcharts({
    grid: {
      bottom: '6%',
      containLabel: true,
      left: '3%',
      right: '12%',
      top: '12%',
    },
    legend: {
      data: [seriesName],
      icon: 'roundRect',
      itemHeight: 10,
      itemWidth: 10,
      right: '2%',
      textStyle: { color: textColor, fontSize: 11 },
      top: '0%',
    },
    series: [
      {
        barWidth: '45%',
        data: sortedData.map((item) => item.count),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: '#3b82f6',
        },
        label: {
          color: axisTextColor,
          fontSize: 11,
          fontWeight: 'bold',
          formatter: `{c} ${timesText}`,
          position: 'right',
          show: true,
        },
        name: seriesName,
        type: 'bar',
      },
    ],
    textStyle: {
      color: textColor,
      fontFamily: 'system-ui, -apple-system, sans-serif',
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
        return `<strong class="text-xs">${item?.code || list[0]?.name}</strong>${fullName}<br/>${list[0]?.marker} ${list[0]?.seriesName}: <strong>${list[0]?.value} ${timesText}</strong>`;
      },
      trigger: 'axis',
    },
    xAxis: {
      axisLabel: {
        color: axisTextColor,
        fontSize: 11,
      },
      minInterval: 1,
      splitLine: {
        lineStyle: {
          color: splitLineColor,
          type: 'dashed',
        },
      },
      type: 'value',
    },
    yAxis: {
      axisLabel: {
        color: axisTextColor,
        fontSize: 11,
        fontWeight: 'bold',
      },
      axisLine: { onZero: false },
      axisTick: { show: false },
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
  <div v-if="props.loading" class="border border-border rounded-xl p-4 bg-card flex flex-col justify-between h-[360px] shadow-sm">
    <SkeletonInput active size="small" style="width: 60%; height: 16px;" class="mb-2" />
    <div class="flex-1 flex flex-col justify-center p-3 space-y-3.5">
      <div v-for="i in 5" :key="i" class="space-y-1.5">
        <div class="flex justify-between items-center text-xs">
          <div class="h-3 bg-muted/50 rounded w-20 animate-pulse"></div>
          <div class="h-3 bg-muted/40 rounded w-10 animate-pulse"></div>
        </div>
        <div class="h-3 bg-muted/30 rounded-full overflow-hidden animate-pulse">
          <div class="bg-primary/30 h-full rounded-full" :style="{ width: `${85 - i * 14}%` }"></div>
        </div>
      </div>
    </div>
  </div>

  <div v-else class="border border-border rounded-xl p-4 bg-card flex flex-col justify-between h-[360px] shadow-sm">
    <div class="flex items-center justify-between pb-2.5 border-b border-border/60 mb-2">
      <h5 class="text-sm font-bold text-foreground uppercase tracking-wider m-0">
        {{ $t('page.ops.chartTopMaintainedTitle') || 'Top Thiết bị bảo trì nhiều nhất' }}
      </h5>
    </div>
    <Spin :spinning="props.loading" class="flex-1 flex flex-col justify-center">
      <div v-if="props.data && props.data.length > 0" class="h-[280px]">
        <EchartsUI ref="chartRef" height="280px" />
      </div>
      <div v-else class="h-[280px] flex items-center justify-center">
        <Empty :description="$t('page.ops.noChartData') || 'Chưa có dữ liệu thống kê'" />
      </div>
    </Spin>
  </div>
</template>
