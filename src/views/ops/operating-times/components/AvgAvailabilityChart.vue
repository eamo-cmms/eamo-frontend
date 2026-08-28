<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, nextTick, ref, watch } from 'vue';

import { $t } from '#/locales';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { Spin } from 'ant-design-vue';

const props = withDefaults(
  defineProps<{
    avgValue?: number;
    workingHours?: number;
    plannedStopHours?: number;
    unplannedStopHours?: number;
    loading?: boolean;
    compact?: boolean;
  }>(),
  {
    avgValue: 0,
    workingHours: 0,
    plannedStopHours: 0,
    unplannedStopHours: 0,
    loading: false,
    compact: false,
  },
);

const { isDark } = usePreferences();
const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const safeAvg = computed(() => Number((props.avgValue ?? 0).toFixed(1)));
const safeWorking = computed(() => Number((props.workingHours ?? 0).toFixed(1)));
const safePlanned = computed(() => Number((props.plannedStopHours ?? 0).toFixed(1)));
const safeUnplanned = computed(() => Number((props.unplannedStopHours ?? 0).toFixed(1)));

async function renderChart() {
  if (props.loading) {
    return;
  }

  await nextTick();
  if (!chartRef.value) {
    return;
  }

  const labelColor = isDark.value ? '#f8fafc' : '#0f172a';
  const textColor = isDark.value ? '#94a3b8' : '#64748b';
  const borderColor = isDark.value ? '#1e293b' : '#ffffff';

  const chartData = [
    { name: $t('page.dashboard.executive.runningTime'), value: safeWorking.value },
    { name: $t('page.dashboard.executive.plannedStop'), value: safePlanned.value },
    { name: $t('page.dashboard.executive.unplannedStop'), value: safeUnplanned.value },
  ].filter((item) => item.value > 0);

  const fallbackData = [
    { name: $t('page.ops.chartAvailable'), value: safeAvg.value },
    { name: $t('page.ops.chartUnavailable'), value: Number((100 - safeAvg.value).toFixed(1)) },
  ];

  const seriesData = chartData.length > 0 ? chartData : fallbackData;

  renderEcharts({
    color: ['#3b82f6', '#94a3b8', '#ef4444'],
    series: [
      {
        avoidLabelOverlap: false,
        center: ['50%', '50%'],
        data: seriesData,
        emphasis: {
          scale: true,
          scaleSize: 4,
        },
        itemStyle: {
          borderColor,
          borderRadius: 6,
          borderWidth: 2,
        },
        label: {
          formatter: () => `{val|${safeAvg.value}%}`,
          position: 'center',
          rich: {
            val: {
              color: labelColor,
              fontSize: props.compact ? 20 : 24,
              fontWeight: 800,
            },
          },
          show: true,
        },
        labelLine: {
          show: false,
        },
        name: $t('page.dashboard.executive.availabilityDistribution'),
        radius: props.compact ? ['55%', '75%'] : ['62%', '84%'],
        type: 'pie',
      },
    ],
    textStyle: {
      color: textColor,
      fontFamily: 'system-ui, -apple-system, sans-serif',
    },
    tooltip: {
      formatter: `{b}: <strong>{c} ${$t('page.dashboard.executive.hrs')}</strong> ({d}%)`,
      trigger: 'item',
    },
  });
}

watch(
  [
    () => props.avgValue,
    () => props.workingHours,
    () => props.plannedStopHours,
    () => props.unplannedStopHours,
    () => props.loading,
    () => isDark.value,
  ],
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
    <!-- Header -->
    <div class="flex items-center justify-between pb-2.5 border-b border-border/60">
      <h5 class="text-sm font-bold uppercase tracking-wider text-foreground m-0">
        {{ $t('page.ops.chartAvgAvailabilityTitle') }}
      </h5>
      <span class="text-[11px] font-semibold text-muted-foreground">
        {{ $t('page.dashboard.executive.availabilityFactor') }}: <strong class="text-foreground">{{ safeAvg }}%</strong>
      </span>
    </div>

    <!-- Chart Body -->
    <Spin :spinning="props.loading" class="flex-1 flex flex-col justify-between">
      <div
        :class="[
          props.compact ? 'h-[135px]' : 'h-[215px]',
          'relative flex items-center justify-center',
        ]"
      >
        <EchartsUI ref="chartRef" :height="props.compact ? '135px' : '215px'" />
      </div>

      <!-- Compact Legend Grid -->
      <div class="grid grid-cols-3 gap-2 pt-2 border-t border-border/60 text-center">
        <div class="p-1 rounded bg-muted/30">
          <div class="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
            <span class="size-1.5 rounded-full bg-blue-500 inline-block" />
            <span>{{ $t('page.dashboard.executive.runningTime') }}</span>
          </div>
          <span class="text-xs font-bold text-foreground mt-0.5 block">
            {{ safeWorking }}{{ $t('page.dashboard.executive.hrs') }}
          </span>
        </div>
        <div class="p-1 rounded bg-muted/30">
          <div class="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
            <span class="size-1.5 rounded-full bg-slate-400 dark:bg-slate-500 inline-block" />
            <span>{{ $t('page.dashboard.executive.plannedStop') }}</span>
          </div>
          <span class="text-xs font-bold text-foreground mt-0.5 block">
            {{ safePlanned }}{{ $t('page.dashboard.executive.hrs') }}
          </span>
        </div>
        <div class="p-1 rounded bg-muted/30">
          <div class="flex items-center justify-center gap-1 text-[10px] text-muted-foreground">
            <span class="size-1.5 rounded-full bg-red-500 inline-block" />
            <span>{{ $t('page.dashboard.executive.unplannedStop') }}</span>
          </div>
          <span class="text-xs font-bold text-red-600 dark:text-red-400 mt-0.5 block">
            {{ safeUnplanned }}{{ $t('page.dashboard.executive.hrs') }}
          </span>
        </div>
      </div>
    </Spin>
  </div>
</template>

