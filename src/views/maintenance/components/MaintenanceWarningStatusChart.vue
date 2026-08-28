<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { computed, nextTick, ref, watch } from 'vue';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { Empty, SkeletonInput, Spin } from 'ant-design-vue';
import { $t } from '#/locales';

interface WarningStatusItem {
  key: string;
  name: string;
  value: number;
  color?: string;
}

const props = withDefaults(
  defineProps<{
    data: WarningStatusItem[];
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

const totalMachines = computed(() => {
  return props.data.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
});

async function renderChart() {
  if (props.loading) {
    return;
  }

  await nextTick();
  if (!chartRef.value) {
    return;
  }

  const textColor = isDark.value ? '#94a3b8' : '#64748b';
  const labelColor = isDark.value ? '#f8fafc' : '#0f172a';
  const pieBorderColor = isDark.value ? '#1e293b' : '#ffffff';

  const STATUS_COLORS: Record<string, string> = {
    healthy: '#3b82f6',   // Blue (Bình thường)
    upcoming: '#f59e0b',  // Amber (Sắp đến hạn)
    overdue: '#ef4444',   // Red (Quá hạn)
  };

  const STATUS_LABELS: Record<string, string> = {
    healthy: $t('page.ops.statusHealthy') || 'Bình thường',
    upcoming: $t('page.ops.statusUpcoming') || 'Sắp đến hạn',
    overdue: $t('page.ops.statusOverdue') || 'Quá hạn bảo trì',
  };

  const machineUnit = $t('page.ops.machineUnit') || 'máy';
  const total = totalMachines.value;

  const chartData = props.data.map((item) => ({
    name: STATUS_LABELS[item.key] || item.name,
    value: item.value,
    itemStyle: {
      color: STATUS_COLORS[item.key] || item.color || '#3b82f6',
    },
  }));

  renderEcharts({
    legend: {
      formatter: (name: string) => {
        const item = chartData.find((d) => d.name === name);
        const val = item?.value ?? 0;
        const pct = total > 0 ? Math.round((val / total) * 100) : 0;
        return `${name}: ${val} (${pct}%)`;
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
        data: chartData,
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
          formatter: () => `{val|${total}}\n{sub|${machineUnit}}`,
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
        labelLine: {
          show: false,
        },
        name: $t('page.ops.chartMaintenanceWarningTitle') || 'Tình trạng bảo trì',
        radius: ['58%', '78%'],
        type: 'pie',
      },
    ],
    textStyle: {
      color: textColor,
      fontFamily: 'system-ui, -apple-system, sans-serif',
    },
    tooltip: {
      formatter: `{b}: <strong>{c} ${machineUnit}</strong> ({d}%)`,
      trigger: 'item',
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
    <div class="flex-1 flex items-center justify-center p-4">
      <div class="w-36 h-36 rounded-full border-8 border-muted/30 dark:border-muted/20 border-t-primary/40 animate-spin flex items-center justify-center">
        <div class="w-16 h-6 bg-muted/40 dark:bg-muted/30 rounded-md animate-pulse"></div>
      </div>
    </div>
  </div>

  <div v-else class="border border-border rounded-xl p-4 bg-card flex flex-col justify-between h-[360px] shadow-sm">
    <div class="flex items-center justify-between pb-2.5 border-b border-border/60 mb-2">
      <h5 class="text-sm font-bold text-foreground uppercase tracking-wider m-0">
        {{ $t('page.ops.chartMaintenanceWarningTitle') || 'Cảnh báo Tình trạng Bảo trì' }}
      </h5>
      <span class="text-[11px] font-semibold text-muted-foreground">
        {{ totalMachines }} {{ $t('page.ops.machineUnit') || 'máy' }}
      </span>
    </div>
    <Spin :spinning="props.loading" class="flex-1 flex flex-col justify-center">
      <div v-if="props.data && props.data.some(d => d.value > 0)" class="h-[280px]">
        <EchartsUI ref="chartRef" height="280px" />
      </div>
      <div v-else class="h-[280px] flex items-center justify-center">
        <Empty :description="$t('page.ops.noChartData') || 'Chưa có dữ liệu thống kê'" />
      </div>
    </Spin>
  </div>
</template>
