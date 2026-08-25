<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import { nextTick, ref, watch } from 'vue';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { Empty, Spin } from 'ant-design-vue';
import { $t } from '#/locales';

interface WarningStatusItem {
  key: string;
  name: string;
  value: number;
  color?: string;
}

const props = defineProps<{
  data: WarningStatusItem[];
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

  const textColor = isDark.value ? '#cbd5e1' : '#4b5563';

  // Bảng màu trạng thái cảnh báo đậm: Xanh dương đậm - Cam đậm - Đỏ đậm
  const STATUS_COLORS: Record<string, string> = {
    healthy: '#2563eb',   // Rich Bold Blue (Bình thường)
    upcoming: '#ea580c',  // Rich Bold Orange/Amber (Sắp đến hạn)
    overdue: '#dc2626',   // Rich Bold Red (Quá hạn)
  };

  const STATUS_LABELS: Record<string, string> = {
    healthy: $t('page.ops.statusHealthy') || 'Bình thường',
    upcoming: $t('page.ops.statusUpcoming') || 'Sắp đến hạn',
    overdue: $t('page.ops.statusOverdue') || 'Quá hạn bảo trì',
  };

  const machineUnit = $t('page.ops.machineUnit') || 'máy';

  const chartData = props.data.map((item) => ({
    name: STATUS_LABELS[item.key] || item.name,
    value: item.value,
    itemStyle: {
      color: STATUS_COLORS[item.key] || item.color || '#2563eb',
    },
  }));

  renderEcharts({
    tooltip: {
      trigger: 'item',
      formatter: `{b}: <b>{c} ${machineUnit}</b> ({d}%)`,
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
        name: $t('page.ops.chartMaintenanceWarningTitle') || 'Tình trạng bảo trì',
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
        {{ $t('page.ops.chartMaintenanceWarningTitle') || 'Cảnh báo Tình trạng Bảo trì' }}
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
