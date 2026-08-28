<script lang="ts" setup>
import { ref, computed, watch, nextTick } from 'vue';
import { DatePicker, Empty, Switch } from 'ant-design-vue';
import dayjs, { type Dayjs } from 'dayjs';
import { $t } from '#/locales';
import { usePreferences } from '@vben/preferences';
import { EchartsUI, useEcharts, type EchartsUIType } from '@vben/plugins/echarts';
import type { UnitOption, ParameterLogItem, EquipmentOption } from '../types';

const RangePicker = DatePicker.RangePicker;

const props = withDefaults(
  defineProps<{
    items: ParameterLogItem[];
    units: UnitOption[];
    parameterIds?: string[];
    parameterId?: string;
    equipmentId?: string;
    equipments?: EquipmentOption[];
  }>(),
  {
    parameterIds: () => [],
    items: () => [],
    units: () => [],
    equipments: () => [],
  }
);

const { isDark } = usePreferences();
const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);
const chartDataLogs = ref<ParameterLogItem[]>([]);
const showLimits = ref(true);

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

// Default date range: 1 month leading up to today
const chartDateRange = ref<[Dayjs, Dayjs]>([
  dayjs().subtract(1, 'month').startOf('day'),
  dayjs().endOf('day'),
]);

const activeParamIds = computed<string[]>(() => {
  if (props.parameterIds && props.parameterIds.length > 0) {
    return props.parameterIds;
  }
  if (props.parameterId) {
    return [props.parameterId];
  }
  return [];
});

function getParamId(item: ParameterLogItem | null | undefined): string | null {
  if (!item) return null;
  return item.equipment_parameter_id || item.equipment_parameter?.id || item.parameter?.id || null;
}

function findParameterDetails(paramId: string) {
  if (props.equipments) {
    for (const equip of props.equipments) {
      if (equip.equipment_parameters) {
        const found = equip.equipment_parameters.find((p) => p.id === paramId);
        if (found) {
          return {
            name: found.name || found.code || paramId,
            code: found.code || found.name || paramId,
            unitId: found.unit_id || null,
            standard: found.standard ?? null,
            standard_min: found.standard_min ?? found.min_value ?? found.lower_limit ?? null,
            standard_max: found.standard_max ?? found.max_value ?? found.upper_limit ?? null,
          };
        }
      }
    }
  }

  if (props.items) {
    for (const item of props.items) {
      const p = item.parameter || item.equipment_parameter;
      if (p && (p.id === paramId || item.equipment_parameter_id === paramId)) {
        return {
          name: p.name || p.code || paramId,
          code: p.code || p.name || paramId,
          unitId: item.unit_id || null,
          standard: p.standard ?? null,
          standard_min: p.standard_min ?? p.min_value ?? p.lower_limit ?? null,
          standard_max: p.standard_max ?? p.max_value ?? p.upper_limit ?? null,
        };
      }
    }
  }

  return { name: paramId, code: paramId, unitId: null, standard: null, standard_min: null, standard_max: null };
}

function getUnitName(unitId: string | null | undefined): string {
  if (!unitId) return '';
  const u = props.units.find((unit) => unit.id === unitId);
  return u ? u.name : '';
}

async function updateChart() {
  const sourceLogs = props.items || [];
  const pIds = activeParamIds.value;

  let filtered = pIds.length > 0
    ? sourceLogs.filter((rec) => {
        const id = getParamId(rec);
        return id && pIds.includes(id);
      })
    : sourceLogs;

  if (chartDateRange.value && chartDateRange.value[0] && chartDateRange.value[1]) {
    const start = chartDateRange.value[0].startOf('day');
    const end = chartDateRange.value[1].endOf('day');
    filtered = filtered.filter((item) => {
      const recDateStr = item.recorded_at || item.created_at;
      if (!recDateStr) return false;
      const recDate = dayjs(recDateStr);
      return (recDate.isAfter(start) || recDate.isSame(start)) && (recDate.isBefore(end) || recDate.isSame(end));
    });
  }

  const sorted = [...filtered].sort((a, b) => {
    const timeA = dayjs(a.recorded_at || a.created_at).valueOf();
    const timeB = dayjs(b.recorded_at || b.created_at).valueOf();
    return timeA - timeB;
  });

  chartDataLogs.value = sorted;
  await nextTick();
  renderLineChart();
}

async function renderLineChart() {
  await nextTick();
  if (!chartRef.value || chartDataLogs.value.length === 0 || activeParamIds.value.length === 0) return;

  const rawTimestamps = chartDataLogs.value.map((item) => {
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

  const logsByParam: Record<string, Map<string, number>> = {};
  chartDataLogs.value.forEach((item) => {
    const pId = getParamId(item);
    if (!pId) return;
    if (!logsByParam[pId]) {
      logsByParam[pId] = new Map();
    }
    const displayDate = dayjs(item.recorded_at || item.created_at).format('YYYY-MM-DD HH:mm');
    const val = isNaN(Number(item.value)) ? 0 : Number(item.value);
    logsByParam[pId].set(displayDate, val);
  });

  const isMultiParam = activeParamIds.value.length > 1;
  const seriesList: any[] = [];
  const legendNames: string[] = [];

  activeParamIds.value.forEach((pId, idx) => {
    const pInfo = findParameterDetails(pId);
    const pCode = pInfo.code || pInfo.name || `Param ${idx + 1}`;
    const unit = getUnitName(pInfo.unitId);
    const seriesLabel = unit ? `${pCode} (${unit})` : pCode;
    legendNames.push(seriesLabel);

    const paramMap = logsByParam[pId] || new Map();
    const color = COLOR_PALETTE[idx % COLOR_PALETTE.length]!;

    const seriesValues = timeLabels.map((t) => {
      return paramMap.has(t) ? paramMap.get(t) : null;
    });

    const markLineData: any[] = [];
    if (showLimits.value) {
      const numericValues = seriesValues.filter((v): v is number => v !== null && !isNaN(v));
      const dataMax = numericValues.length > 0 ? Math.max(...numericValues) : null;
      const dataMin = numericValues.length > 0 ? Math.min(...numericValues) : null;
      const dataAvg = numericValues.length > 0
        ? Number((numericValues.reduce((a, b) => a + b, 0) / numericValues.length).toFixed(2))
        : null;

      // 1. Tối đa (Standard Max or Data Max)
      const maxVal = pInfo.standard_max !== null && pInfo.standard_max !== undefined && !isNaN(Number(pInfo.standard_max))
        ? Number(pInfo.standard_max)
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
      const avgOrStdVal = pInfo.standard !== null && pInfo.standard !== undefined && !isNaN(Number(pInfo.standard))
        ? Number(pInfo.standard)
        : dataAvg;

      if (avgOrStdVal !== null) {
        const isStd = pInfo.standard !== null && pInfo.standard !== undefined && !isNaN(Number(pInfo.standard));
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
      const minVal = pInfo.standard_min !== null && pInfo.standard_min !== undefined && !isNaN(Number(pInfo.standard_min))
        ? Number(pInfo.standard_min)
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
      left: '2.5%',
      right: '6%',
      bottom: '10%',
      top: isMultiParam ? '14%' : '10%',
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
        color: axisTextColor,
        fontSize: 11,
        rotate: timeLabels.length > 10 ? 30 : 0,
      },
      axisTick: { alignWithLabel: true },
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
  [() => props.items, () => props.parameterIds, () => props.parameterId, () => showLimits.value, () => chartDateRange.value, () => isDark.value],
  () => {
    updateChart();
  },
  { deep: true, immediate: true }
);
</script>

<template>
  <div class="border border-border rounded-xl p-4 bg-card shadow-sm space-y-3">
    <!-- Chart Top Controls Header -->
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
      <div class="flex items-center gap-2">
        <h5 class="text-xs font-bold text-foreground uppercase tracking-wider m-0">
          {{ $t('page.ops.parameter') }}
        </h5>
      </div>

      <div class="flex items-center gap-3">
        <!-- Switch nút gạt đóng mở 3 giá trị (Tối đa, Tối thiểu, Trung bình) -->
        <div class="flex items-center gap-1.5">
          <span class="text-xs text-muted-foreground">
            {{ $t('page.ops.showLimits') }}:
          </span>
          <Switch v-model:checked="showLimits" size="small" />
        </div>

        <div class="flex items-center gap-2">
          <span class="text-xs font-medium text-gray-500 whitespace-nowrap">
            Range:
          </span>
          <RangePicker
            v-model:value="chartDateRange"
            format="YYYY-MM-DD"
            allow-clear
            class="w-[260px]"
          />
        </div>
      </div>
    </div>

    <!-- Chart Body / Empty State -->
    <div v-if="chartDataLogs.length > 0" class="h-[320px]">
      <EchartsUI ref="chartRef" height="320px" />
    </div>
    <div v-else class="py-12 flex justify-center">
      <Empty :description="$t('page.equipment.chartNoData')" />
    </div>
  </div>
</template>
