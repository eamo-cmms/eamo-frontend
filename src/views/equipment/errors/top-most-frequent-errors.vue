<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, nextTick, ref, watch } from 'vue';

import { $t } from '#/locales';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { Empty, SkeletonInput } from 'ant-design-vue';

interface EquipmentOption {
  code: string;
  id: string;
  name: string;
}

interface ErrorItem {
  equipment?: EquipmentOption[];
  fix?: string;
  id: string;
  name: string;
  protection_measures?: string;
  reason?: string;
}

interface MappedItem {
  count: number;
  name: string;
}

const props = withDefaults(
  defineProps<{
    errors?: ErrorItem[];
    loading?: boolean;
  }>(),
  {
    errors: () => [],
    loading: false,
  },
);

const { isDark } = usePreferences();
const barChartRef = ref<EchartsUIType>();
const pieChartRef = ref<EchartsUIType>();
const { renderEcharts: renderBarChart } = useEcharts(barChartRef);
const { renderEcharts: renderPieChart } = useEcharts(pieChartRef);

const chartData = computed(() => {
  const data = props.errors || [];
  const mapped: MappedItem[] = data.map((d: ErrorItem) => ({
    count: d.equipment ? d.equipment.length : 0,
    name: d.name,
  }));

  mapped.sort((a: MappedItem, b: MappedItem) => a.count - b.count);
  return mapped.slice(-10);
});

const totalLinked = computed(() => {
  return chartData.value.reduce((sum: number, val: MappedItem) => sum + val.count, 0);
});

async function updateCharts() {
  if (props.loading) {
    return;
  }

  await nextTick();
  if (!barChartRef.value || !pieChartRef.value) {
    return;
  }

  const items = chartData.value;
  const names = items.map((d) => d.name);
  const counts = items.map((d) => d.count);
  const total = totalLinked.value;

  const axisTextColor = isDark.value ? '#cbd5e1' : '#475569';
  const textColor = isDark.value ? '#94a3b8' : '#64748b';
  const labelColor = isDark.value ? '#f8fafc' : '#0f172a';
  const pieBorderColor = isDark.value ? '#1e293b' : '#ffffff';
  const splitLineColor = isDark.value ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';

  const signatureColors = [
    '#3b82f6', // 1. Core Base Blue
    '#0ea5e9', // 2. Sky Blue
    '#6366f1', // 3. Indigo
    '#06b6d4', // 4. Cyan Teal
    '#2563eb', // 5. Royal Blue
    '#8b5cf6', // 6. Violet Blue
    '#38bdf8', // 7. Light Azure
    '#1d4ed8', // 8. Deep Cobalt
    '#14b8a6', // 9. Modern Teal
    '#818cf8', // 10. Soft Indigo
  ];

  const seriesLabel = $t('page.equipment.chartEquipmentLinks');

  renderBarChart({
    grid: {
      bottom: '6%',
      containLabel: true,
      left: '3%',
      right: '8%',
      top: '12%',
    },
    legend: {
      data: [seriesLabel],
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
        data: counts.map((v) => ({
          itemStyle: {
            color: '#3b82f6',
          },
          label: {
            color: axisTextColor,
            fontSize: 11,
            fontWeight: 'bold',
            formatter: '{c}',
            position: 'right',
            show: true,
          },
          value: v,
        })),
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
        },
        name: seriesLabel,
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
          name: string;
          value: number;
        }[];
        if (!Array.isArray(list) || list.length === 0) {
          return '';
        }
        const p = list[0];
        if (!p) return '';
        return `<strong class="text-xs">${p.name}</strong><br/>${seriesLabel}: <strong>${p.value}</strong>`;
      },
      trigger: 'axis',
    },
    xAxis: {
      axisLabel: { color: axisTextColor, fontSize: 11 },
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
        overflow: 'truncate',
        width: 140,
      },
      axisLine: { onZero: false },
      axisTick: { show: false },
      data: names,
      type: 'category',
    },
  });

  renderPieChart({
    color: signatureColors,
    legend: {
      formatter: (name: string) => {
        const item = items.find((d) => d.name === name);
        const pct = total > 0 ? Math.round(((item?.count ?? 0) / total) * 100) : 0;
        const shortName = name.length > 20 ? `${name.slice(0, 18)}…` : name;
        return `${shortName} (${pct}%)`;
      },
      icon: 'circle',
      itemHeight: 8,
      itemWidth: 8,
      orient: 'vertical',
      right: '2%',
      textStyle: { color: textColor, fontSize: 11 },
      top: 'middle',
    },
    series: [
      {
        avoidLabelOverlap: true,
        center: ['30%', '50%'],
        data: items.map((d: MappedItem, idx: number) => {
          const isEmergency =
            d.name.toLowerCase().includes('emergency stop') ||
            d.name.toLowerCase().includes('dừng khẩn cấp');
          return {
            itemStyle: {
              color: isEmergency
                ? '#ef4444'
                : signatureColors[idx % signatureColors.length],
            },
            name: d.name,
            value: d.count,
          };
        }),
        emphasis: {
          scale: true,
          scaleSize: 4,
        },
        itemStyle: {
          borderColor: pieBorderColor,
          borderRadius: 6,
          borderWidth: 2,
        },
        label: {
          formatter: () => `{val|${total}}\n{sub|${$t('page.equipment.chartLinksLabel')}}`,
          position: 'center',
          rich: {
            sub: {
              color: textColor,
              fontSize: 11,
              lineHeight: 18,
            },
            val: {
              color: labelColor,
              fontSize: 22,
              fontWeight: 800,
            },
          },
          show: true,
        },
        labelLine: { show: false },
        name: $t('page.equipment.chartErrorCount'),
        radius: ['58%', '80%'],
        type: 'pie',
      },
    ],
    textStyle: {
      color: textColor,
      fontFamily: 'system-ui, -apple-system, sans-serif',
    },
    tooltip: {
      formatter: (params: unknown) => {
        const p = params as {
          name: string;
          percent: number;
          value: number;
        };
        return `<strong class="text-xs">${p.name}</strong><br/>${seriesLabel}: <strong>${p.value}</strong> (${p.percent}%)`;
      },
      trigger: 'item',
    },
  });
}

watch(
  [() => props.errors, () => props.loading, () => isDark.value],
  () => {
    updateCharts();
  },
  { deep: true, immediate: true },
);
</script>

<template>
  <div v-if="props.loading" class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <!-- Skeleton Card 1 -->
    <div class="border border-border rounded-xl p-4 bg-card flex flex-col justify-between h-[360px] shadow-sm">
      <SkeletonInput active size="small" style="width: 55%; height: 16px;" class="mb-2" />
      <div class="flex-1 flex flex-col justify-center p-3 space-y-3.5">
        <div v-for="i in 5" :key="i" class="space-y-1.5">
          <div class="flex justify-between items-center text-xs">
            <div class="h-3 bg-muted/50 rounded w-20 animate-pulse"></div>
            <div class="h-3 bg-muted/40 rounded w-8 animate-pulse"></div>
          </div>
          <div class="h-3 bg-muted/30 rounded-full overflow-hidden animate-pulse">
            <div class="bg-primary/30 h-full rounded-full" :style="{ width: `${80 - i * 12}%` }"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Skeleton Card 2 -->
    <div class="border border-border rounded-xl p-4 bg-card flex flex-col justify-between h-[360px] shadow-sm">
      <SkeletonInput active size="small" style="width: 50%; height: 16px;" class="mb-2" />
      <div class="flex-1 flex items-center justify-center p-4">
        <div class="w-36 h-36 rounded-full border-8 border-muted/30 dark:border-muted/20 border-t-primary/40 animate-spin flex items-center justify-center">
          <div class="w-16 h-6 bg-muted/40 dark:bg-muted/30 rounded-md animate-pulse"></div>
        </div>
      </div>
    </div>
  </div>

  <div v-else-if="props.errors && props.errors.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-4">
    <!-- Bar Chart Card -->
    <div class="border border-border rounded-xl p-4 bg-card flex flex-col justify-between h-[360px] shadow-sm">
      <div class="flex items-center justify-between pb-2.5 border-b border-border/60 mb-2">
        <h5 class="text-sm font-bold uppercase tracking-wider text-foreground m-0">
          {{ $t('page.equipment.chartFrequencyTitle') }}
        </h5>
        <span class="text-[11px] font-semibold text-muted-foreground">
          Top 10
        </span>
      </div>
      <div class="h-[280px]">
        <EchartsUI ref="barChartRef" height="280px" />
      </div>
    </div>

    <!-- Pie Chart Card -->
    <div class="border border-border rounded-xl p-4 bg-card flex flex-col justify-between h-[360px] shadow-sm">
      <div class="flex items-center justify-between pb-2.5 border-b border-border/60 mb-2">
        <h5 class="text-sm font-bold uppercase tracking-wider text-foreground m-0">
          {{ $t('page.equipment.chartRatioTitle') }}
        </h5>
        <span class="text-[11px] font-semibold text-muted-foreground">
          {{ $t('page.equipment.chartLinksLabel') }}: <strong class="text-foreground">{{ totalLinked }}</strong>
        </span>
      </div>
      <div class="h-[280px]">
        <EchartsUI ref="pieChartRef" height="280px" />
      </div>
    </div>
  </div>

  <!-- Empty State -->
  <div v-else class="border border-border rounded-xl p-8 bg-card flex items-center justify-center shadow-sm">
    <Empty :description="$t('page.equipment.chartNoData')" />
  </div>
</template>
