<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { nextTick, ref, watch } from 'vue';

import { $t } from '#/locales';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { Empty, Spin } from 'ant-design-vue';

interface OperatingItemData {
  actualOp: number;
  name: string;
  unplannedStop: number;
}

const props = withDefaults(
  defineProps<{
    data: OperatingItemData[];
    loading?: boolean;
    compact?: boolean;
  }>(),
  {
    loading: false,
    compact: false,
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

  const runningLabel = $t('page.ops.actualOperatingTime');
  const downtimeLabel = $t('page.ops.unplannedStopTime');
  const hrsUnit = $t('page.dashboard.executive.hrs');

  renderEcharts({
    grid: {
      bottom: props.compact ? '6%' : '8%',
      containLabel: true,
      left: '3%',
      right: '6%',
      top: props.compact ? '12%' : '14%',
    },
    legend: {
      data: [runningLabel, downtimeLabel],
      icon: 'roundRect',
      itemHeight: 10,
      itemWidth: 10,
      right: '2%',
      textStyle: { color: textColor, fontSize: 11 },
      top: '0%',
    },
    series: [
      {
        barWidth: props.compact ? '40%' : '50%',
        data: props.data.map((item) => Number(item.actualOp.toFixed(2))),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: '#3b82f6',
        },
        name: runningLabel,
        stack: 'total',
        type: 'bar',
      },
      {
        barWidth: props.compact ? '40%' : '50%',
        data: props.data.map((item) => -Number(item.unplannedStop.toFixed(2))),
        itemStyle: {
          borderRadius: [4, 0, 0, 4],
          color: '#ef4444',
        },
        name: downtimeLabel,
        stack: 'total',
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
          marker: string;
          name: string;
          seriesName: string;
          value: number;
        }[];
        if (!Array.isArray(list) || list.length === 0) {
          return '';
        }
        let res = `<strong class="text-xs">${list[0]?.name}</strong><br/>`;
        list.forEach((p) => {
          res += `${p.marker} ${p.seriesName}: <strong>${Math.abs(Number(p.value))} ${hrsUnit}</strong><br/>`;
        });
        return res;
      },
      trigger: 'axis',
    },
    xAxis: {
      axisLabel: {
        color: axisTextColor,
        fontSize: 11,
        formatter: (value: number) => `${Math.abs(value)} ${hrsUnit}`,
      },
      splitLine: {
        lineStyle: {
          color: splitLineColor,
          type: 'dashed',
        },
      },
      type: 'value',
    },
    yAxis: {
      axisLabel: { color: axisTextColor, fontSize: 11, fontWeight: 'medium' },
      axisLine: { onZero: false },
      axisTick: { show: false },
      data: props.data.map((item) => item.name),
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
  <div
    :class="[
      'border border-border rounded-xl p-4 bg-card flex flex-col justify-between shadow-sm',
      props.compact ? 'h-[240px]' : 'h-[360px]',
    ]"
  >
    <div class="flex items-center justify-between pb-2.5 border-b border-border/60 mb-2">
      <h5 class="text-sm font-bold text-foreground uppercase tracking-wider m-0">
        {{ $t('page.ops.chartLongestOperatingTitle') }}
      </h5>
    </div>
    <Spin :spinning="props.loading" class="flex-1 flex flex-col justify-center">
      <div v-if="props.data && props.data.length > 0" :class="props.compact ? 'h-[175px]' : 'h-[280px]'">
        <EchartsUI ref="chartRef" :height="props.compact ? '175px' : '280px'" />
      </div>
      <div v-else :class="[props.compact ? 'h-[175px]' : 'h-[280px]', 'flex items-center justify-center']">
        <Empty :description="$t('page.ops.noChartData')" />
      </div>
    </Spin>
  </div>
</template>

