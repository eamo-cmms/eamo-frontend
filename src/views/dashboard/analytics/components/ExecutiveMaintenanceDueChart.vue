<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';
import { computed, nextTick, ref, watch } from 'vue';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { Empty, Spin } from 'ant-design-vue';
import { $t } from '#/locales';

interface MaintenanceItemData {
  name: string;
  remaining: number;
}

const props = withDefaults(
  defineProps<{
    data?: MaintenanceItemData[];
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

const urgentCount = computed(() => props.data.filter((d) => d.remaining <= 20).length);
const warningCount = computed(() => props.data.filter((d) => d.remaining > 20 && d.remaining <= 50).length);

function getBarColor(value: number) {
  if (value <= 20) return '#ef4444'; // red-500: Khẩn cấp
  if (value <= 50) return '#f59e0b'; // amber-500: Cần chú ý
  return '#3b82f6'; // blue-500: Bình thường / An toàn
}

async function renderChart() {
  if (props.loading) return;
  await nextTick();
  if (!chartRef.value) return;

  const axisTextColor = isDark.value ? '#cbd5e1' : '#475569';
  const textColor = isDark.value ? '#94a3b8' : '#64748b';
  const splitLineColor = isDark.value ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';

  const names = props.data.map((item) => item.name);
  const hrsUnit = $t('page.dashboard.executive.hrs');
  const seriesData = props.data.map((item) => ({
    value: item.remaining,
    itemStyle: {
      borderRadius: [0, 4, 4, 0] as [number, number, number, number],
      color: getBarColor(item.remaining),
    },
  }));

  renderEcharts({
    grid: {
      left: '2%',
      right: '6%',
      bottom: '4%',
      top: '4%',
      containLabel: true,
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
        const p = list[0];
        if (!p) return '';
        const val = Number(p.value);
        return `<strong class="text-xs">${p.name}</strong><br/>${$t('page.ops.chartRemainingHours')}: <strong>${val} ${hrsUnit}</strong>`;
      },
    },
    xAxis: {
      type: 'value',
      axisLabel: {
        color: axisTextColor,
        fontSize: 11,
        formatter: `{value}${hrsUnit}`,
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
      axisLine: { show: true },
      axisTick: { show: false },
    },
    series: [
      {
        name: $t('page.ops.chartRemainingHours'),
        type: 'bar',
        barWidth: 14,
        barCategoryGap: '20%',
        data: seriesData,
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
    <div class="flex items-center justify-start pb-2.5 border-b border-border/60">
      <h4 class="text-xs font-bold uppercase tracking-wider text-foreground m-0">
        {{ $t('page.dashboard.executive.maintenanceDueForecast') }}
      </h4>

      <!-- Clean Status Pills -->       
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
