<script lang="ts" setup>
import { ref, watch, nextTick, computed } from 'vue';
import { Empty, Skeleton } from 'ant-design-vue';
import dayjs from 'dayjs';
import { $t } from '#/locales';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts, type EchartsUIType } from '@vben/plugins/echarts';
import type { ParameterLogItem, ParameterOption, UnitOption } from '#/views/ops/parameter-log/types';

const props = withDefaults(
  defineProps<{
    items?: ParameterLogItem[];
    parameterInfo?: ParameterOption | null;
    parameters?: ParameterOption[];
    units?: UnitOption[];
    unitName?: string;
    loading?: boolean;
    showLimits?: boolean;
  }>(),
  {
    items: () => [],
    parameters: () => [],
    units: () => [],
    showLimits: false,
    loading: false,
  }
);

const { isDark } = usePreferences();
const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const COLOR_PALETTE = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#f97316', // orange
  '#14b8a6', // teal
  '#6366f1', // indigo
  '#84cc16', // lime
];

const activeParameters = computed<ParameterOption[]>(() => {
  if (props.parameters && props.parameters.length > 0) {
    return props.parameters;
  }
  if (props.parameterInfo) {
    return [props.parameterInfo];
  }
  return [];
});

function getUnitName(unitId?: string | null): string {
  if (!unitId) return props.unitName || '';
  const u = props.units?.find((item) => item.id === unitId);
  return u ? u.name : (props.unitName || '');
}

async function updateChart() {
  await nextTick();
  if (!chartRef.value || props.items.length === 0 || activeParameters.value.length === 0) return;

  // Extract all unique dates/times from items, sorted ascending
  const rawTimestamps = props.items.map((item) => {
    const raw = item.recorded_at || item.created_at;
    return {
      raw,
      ms: dayjs(raw).valueOf(),
      displayDate: dayjs(raw).format('YYYY-MM-DD HH:mm'),
    };
  });

  const dateMap = new Map<string, number>();
  rawTimestamps.forEach((t) => {
    if (!dateMap.has(t.displayDate)) {
      dateMap.set(t.displayDate, t.ms);
    }
  });

  const sortedTimeEntries = Array.from(dateMap.entries()).sort((a, b) => a[1] - b[1]);
  const timeLabels = sortedTimeEntries.map((e) => e[0]);

  const axisTextColor = isDark.value ? '#cbd5e1' : '#4b5563';
  const textColor = isDark.value ? '#f8fafc' : '#1e293b';
  const splitLineColor = isDark.value ? 'rgba(255,255,255,0.1)' : '#e2e8f0';

  // Group items by parameter id
  const logsByParam: Record<string, Map<string, number>> = {};
  props.items.forEach((item) => {
    const pId = item.equipment_parameter_id;
    if (!logsByParam[pId]) {
      logsByParam[pId] = new Map();
    }
    const displayDate = dayjs(item.recorded_at || item.created_at).format('YYYY-MM-DD HH:mm');
    const val = isNaN(Number(item.value)) ? 0 : Number(item.value);
    logsByParam[pId].set(displayDate, val);
  });

  const isMultiParam = activeParameters.value.length > 1;

  const seriesList: any[] = [];
  const legendNames: string[] = [];

  activeParameters.value.forEach((p, idx) => {
    const pId = p.id;
    const pCode = p.code || p.name || `Param ${idx + 1}`;
    const unit = getUnitName(p.unit_id);
    const seriesLabel = unit ? `${pCode} (${unit})` : pCode;
    legendNames.push(seriesLabel);

    const paramMap = logsByParam[pId] || new Map();
    const color = COLOR_PALETTE[idx % COLOR_PALETTE.length]!;

    const seriesValues = timeLabels.map((t) => {
      return paramMap.has(t) ? paramMap.get(t) : null;
    });

    const markLineData: Record<string, unknown>[] = [];
    if (props.showLimits) {
      const numericValues = seriesValues.filter((v): v is number => v !== null && !isNaN(v));
      const dataMax = numericValues.length > 0 ? Math.max(...numericValues) : null;
      const dataMin = numericValues.length > 0 ? Math.min(...numericValues) : null;
      const dataAvg = numericValues.length > 0
        ? Number((numericValues.reduce((a, b) => a + b, 0) / numericValues.length).toFixed(2))
        : null;

      // 1. Tối đa (Standard Max or Data Max)
      const maxVal = p.standard_max !== null && p.standard_max !== undefined && !isNaN(Number(p.standard_max))
        ? Number(p.standard_max)
        : dataMax;

      if (maxVal !== null) {
        markLineData.push({
          name: `${pCode} Max`,
          yAxis: maxVal,
          label: {
            show: true,
            formatter: isMultiParam ? `${pCode} Max: ${maxVal}` : `Max: ${maxVal}${unit ? ' ' + unit : ''}`,
            position: 'end',
            color: '#ef4444',
            fontSize: 10,
            fontWeight: 'bold',
          },
          lineStyle: {
            color: '#ef4444',
            type: 'dashed',
            width: 1.5,
          },
        });
      }

      // 2. Trung bình / Chuẩn (Standard or Data Average)
      const avgOrStdVal = p.standard !== null && p.standard !== undefined && !isNaN(Number(p.standard))
        ? Number(p.standard)
        : dataAvg;

      if (avgOrStdVal !== null) {
        const isStd = p.standard !== null && p.standard !== undefined && !isNaN(Number(p.standard));
        const prefix = isStd ? 'Std' : 'Avg';
        markLineData.push({
          name: `${pCode} ${prefix}`,
          yAxis: avgOrStdVal,
          label: {
            show: true,
            formatter: isMultiParam ? `${pCode} ${prefix}: ${avgOrStdVal}` : `${prefix}: ${avgOrStdVal}${unit ? ' ' + unit : ''}`,
            position: 'end',
            color: '#64748b',
            fontSize: 10,
            fontWeight: 'bold',
          },
          lineStyle: {
            color: '#64748b',
            type: 'dashed',
            width: 1.5,
          },
        });
      }

      // 3. Tối thiểu (Standard Min or Data Min)
      const minVal = p.standard_min !== null && p.standard_min !== undefined && !isNaN(Number(p.standard_min))
        ? Number(p.standard_min)
        : dataMin;

      if (minVal !== null) {
        markLineData.push({
          name: `${pCode} Min`,
          yAxis: minVal,
          label: {
            show: true,
            formatter: isMultiParam ? `${pCode} Min: ${minVal}` : `Min: ${minVal}${unit ? ' ' + unit : ''}`,
            position: 'end',
            color: '#ef4444',
            fontSize: 10,
            fontWeight: 'bold',
          },
          lineStyle: {
            color: '#ef4444',
            type: 'dashed',
            width: 1.5,
          },
        });
      }
    }

    const seriesItem: any = {
      name: seriesLabel,
      type: 'line',
      smooth: true,
      connectNulls: true,
      showSymbol: seriesValues.filter((v) => v !== null).length <= 1,
      symbolSize: 6,
      itemStyle: { color },
      lineStyle: {
        width: 2.5,
        color,
      },
      data: seriesValues,
    };

    if (!isMultiParam) {
      seriesItem.areaStyle = {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: `${color}40` },
            { offset: 1, color: `${color}05` },
          ],
        },
      };
    }

    if (markLineData.length > 0) {
      seriesItem.markLine = {
        symbol: ['none', 'none'],
        data: markLineData,
      };
    }

    seriesList.push(seriesItem);
  });

  renderEcharts({
    grid: {
      left: '1.5%',
      right: '6%',
      bottom: '8%',
      top: isMultiParam ? '14%' : '8%',
      containLabel: true,
    },
    legend: isMultiParam
      ? {
          show: true,
          top: '0%',
          right: '2%',
          type: 'scroll',
          icon: 'roundRect',
          itemWidth: 12,
          itemHeight: 8,
          textStyle: { color: textColor, fontSize: 11 },
          data: legendNames,
        }
      : undefined,
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line' },
      formatter: (params: unknown) => {
        const list = params as {
          marker: string;
          seriesName: string;
          value: number | null;
          name: string;
        }[];
        if (!Array.isArray(list) || list.length === 0) return '';
        let res = `<strong class="text-xs">${list[0]?.name}</strong><br/>`;
        list.forEach((p) => {
          if (p.value !== null && p.value !== undefined) {
            res += `${p.marker} ${p.seriesName}: <strong>${p.value}</strong><br/>`;
          }
        });
        return res;
      },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: timeLabels,
      axisLabel: {
        show: true,
        color: axisTextColor,
        fontSize: 9,
        rotate: timeLabels.length > 8 ? 25 : 0,
        hideOverlap: true,
      },
      axisTick: { show: true, alignWithLabel: true },
      axisLine: { show: true },
    },
    yAxis: {
      type: 'value',
      name: $t('page.ops.value'),
      nameTextStyle: { color: axisTextColor, fontSize: 11 },
      axisLabel: { color: axisTextColor, fontSize: 11 },
      splitLine: {
        lineStyle: { type: 'dashed', color: splitLineColor, opacity: 0.7 },
      },
    },
    series: seriesList,
    textStyle: {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      color: textColor,
    },
  });
}

watch(
  [() => props.items, () => props.parameters, () => props.parameterInfo, () => props.showLimits, () => isDark.value],
  () => {
    updateChart();
  },
  { deep: true, immediate: true }
);
</script>

<template>
  <div v-if="props.loading" class="h-[230px] p-4 flex flex-col justify-center border border-dashed border-border/40 rounded-lg bg-muted/5">
    <Skeleton active :paragraph="{ rows: 4, width: ['100%', '92%', '96%', '88%'] }" :title="false" />
  </div>
  <div v-else-if="props.items && props.items.length > 0 && activeParameters.length > 0" class="h-[230px]">
    <EchartsUI ref="chartRef" height="230px" />
  </div>
  <div v-else class="h-[230px] flex items-center justify-center">
    <Empty :description="$t('page.ops.chartNoData')" />
  </div>
</template>
