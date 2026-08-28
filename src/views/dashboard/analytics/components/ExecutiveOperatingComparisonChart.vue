<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';
import { nextTick, ref, watch } from 'vue';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { Empty, Spin } from 'ant-design-vue';
import { $t } from '#/locales';

interface OperatingItemData {
  actualOp: number;
  name: string;
  unplannedStop: number;
}

const props = withDefaults(
  defineProps<{
    data?: OperatingItemData[];
    loading?: boolean;
  }>(),
  {
    data: () => [],
    loading: false,
  }
);

const { isDark } = usePreferences();
const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

async function renderChart() {
  if (props.loading) return;
  await nextTick();
  if (!chartRef.value) return;

  const axisTextColor = isDark.value ? '#cbd5e1' : '#475569';
  const textColor = isDark.value ? '#94a3b8' : '#64748b';
  const splitLineColor = isDark.value ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';

  const names = props.data.map((item) => item.name);
  const actualValues = props.data.map((item) => Number(item.actualOp.toFixed(1)));
  const unplannedValues = props.data.map((item) => -Number(item.unplannedStop.toFixed(1)));

  const runningLabel = $t('page.dashboard.executive.runningTime');
  const downtimeLabel = $t('page.dashboard.executive.unplannedStop');
  const hrsUnit = $t('page.dashboard.executive.hrs');

  renderEcharts({
    grid: {
      left: '2%',
      right: '4%',
      bottom: '4%',
      top: '12%',
      containLabel: true,
    },
    legend: {
      top: '0%',
      right: '2%',
      icon: 'roundRect',
      itemWidth: 10,
      itemHeight: 10,
      textStyle: { color: textColor, fontSize: 11 },
      data: [runningLabel, downtimeLabel],
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: unknown) => {
        const list = params as {
          marker: string;
          name: string;
          seriesName: string;
          value: number;
        }[];
        if (!Array.isArray(list) || list.length === 0) return '';
        let res = `<strong class="text-xs">${list[0]?.name}</strong><br/>`;
        list.forEach((p) => {
          res += `${p.marker} ${p.seriesName}: <strong>${Math.abs(Number(p.value))} ${hrsUnit}</strong><br/>`;
        });
        return res;
      },
    },
    xAxis: {
      type: 'value',
      axisLabel: {
        color: axisTextColor,
        fontSize: 11,
        formatter: (value: number) => `${Math.abs(value)}${hrsUnit}`,
      },
      splitLine: {
        lineStyle: {
          color: splitLineColor,
          type: 'dashed',
        },
      },
    },
    yAxis: {
      type: 'category',
      data: names,
      axisLabel: {
        color: axisTextColor,
        fontSize: 11,
        fontWeight: 'bold',
      },
      axisLine: { onZero: false },
      axisTick: { show: false },
    },
    series: [
      {
        name: runningLabel,
        type: 'bar',
        stack: 'total',
        barWidth: 14,
        barCategoryGap: '20%',
        itemStyle: {
          color: '#3b82f6',
          borderRadius: [0, 4, 4, 0],
        },
        data: actualValues,
      },
      {
        name: downtimeLabel,
        type: 'bar',
        stack: 'total',
        barWidth: 14,
        barCategoryGap: '20%',
        itemStyle: {
          color: '#ef4444',
          borderRadius: [4, 0, 0, 4],
        },
        data: unplannedValues,
      },
    ],
    textStyle: {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      color: textColor,
    },
  });
}

watch(
  [() => props.data, () => props.loading, () => isDark.value],
  () => {
    renderChart();
  },
  { deep: true, immediate: true }
);
</script>

<template>
  <div class="flex flex-col h-full rounded-xl border border-border bg-card p-4 shadow-sm">
    <!-- Header -->
    <div class="flex items-center justify-between pb-2.5 border-b border-border/60">
      <h4 class="text-xs font-bold uppercase tracking-wider text-foreground m-0">
        {{ $t('page.dashboard.executive.operatingVsDowntime') }}
      </h4>
    </div>

    <!-- Chart Body -->
    <Spin :spinning="props.loading" class="flex-1 flex flex-col justify-center">
      <div v-if="props.data && props.data.length > 0" class="h-[200px]">
        <EchartsUI ref="chartRef" height="200px" />
      </div>
      <div v-else class="h-[200px] flex items-center justify-center">
        <Empty :description="$t('page.ops.noChartData')" />
      </div>
    </Spin>
  </div>
</template>
